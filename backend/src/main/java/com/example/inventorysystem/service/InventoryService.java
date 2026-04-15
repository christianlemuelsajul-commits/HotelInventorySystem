package com.example.inventorysystem.service;

import com.example.inventorysystem.dto.InventoryItemDto;
import com.example.inventorysystem.dto.InventoryItemRequest;
import com.example.inventorysystem.dto.ImageUploadResponse;
import com.example.inventorysystem.dto.MovementTrendPointDto;
import com.example.inventorysystem.dto.StockSummaryDto;
import com.example.inventorysystem.dto.StockTransactionDto;
import com.example.inventorysystem.dto.StockTransactionRequest;
import com.example.inventorysystem.entity.Department;
import com.example.inventorysystem.entity.InventoryItem;
import com.example.inventorysystem.entity.Location;
import com.example.inventorysystem.entity.StockBalance;
import com.example.inventorysystem.entity.StockTransaction;
import com.example.inventorysystem.entity.StockTransactionType;
import com.example.inventorysystem.exception.BadRequestException;
import com.example.inventorysystem.exception.ResourceNotFoundException;
import com.example.inventorysystem.repository.InventoryItemRepository;
import com.example.inventorysystem.repository.LocationRepository;
import com.example.inventorysystem.repository.StockBalanceRepository;
import com.example.inventorysystem.repository.StockTransactionRepository;
import com.example.inventorysystem.security.AuditLogService;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.UUID;

@Service
public class InventoryService {
    private final InventoryItemRepository itemRepository;
    private final StockTransactionRepository transactionRepository;
    private final LocationRepository locationRepository;
    private final StockBalanceRepository stockBalanceRepository;
    private final AuditLogService auditLogService;
    private final Path uploadPath;

    public InventoryService(
            InventoryItemRepository itemRepository,
            StockTransactionRepository transactionRepository,
            LocationRepository locationRepository,
            StockBalanceRepository stockBalanceRepository,
            AuditLogService auditLogService,
            @Value("${app.upload.dir:uploads}") String uploadDir
    ) {
        this.itemRepository = itemRepository;
        this.transactionRepository = transactionRepository;
        this.locationRepository = locationRepository;
        this.stockBalanceRepository = stockBalanceRepository;
        this.auditLogService = auditLogService;
        this.uploadPath = Paths.get(uploadDir).toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.uploadPath);
        } catch (IOException ex) {
            throw new IllegalStateException("Unable to initialize upload directory.", ex);
        }
    }

    public List<InventoryItemDto> getItems(int page, int size, String keyword) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(size, 1), 100);
        if (keyword == null || keyword.isBlank()) {
            return itemRepository
                    .findAll(PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "id")))
                    .stream()
                    .map(this::toItemDto)
                    .toList();
        }
        String normalized = keyword.trim();
        return itemRepository
                .findByNameContainingIgnoreCaseOrCategoryContainingIgnoreCase(
                        normalized, normalized, PageRequest.of(safePage, safeSize))
                .stream()
                .map(this::toItemDto)
                .toList();
    }

    public InventoryItemDto getItemById(Long id) {
        InventoryItem item = itemRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Inventory item not found: " + id));
        return toItemDto(item);
    }

    public InventoryItemDto createItem(InventoryItemRequest request) {
        if (itemRepository.existsBySku(request.sku())) {
            throw new BadRequestException("SKU already exists: " + request.sku());
        }
        InventoryItem item = new InventoryItem();
        updateItemFields(item, request);
        InventoryItem saved = itemRepository.save(item);
        auditLogService.log("INVENTORY_ITEM_CREATED", "itemId=" + saved.getId() + " sku=" + saved.getSku());
        return toItemDto(saved);
    }

    public InventoryItemDto updateItem(Long id, InventoryItemRequest request) {
        InventoryItem item = itemRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Inventory item not found: " + id));
        itemRepository.findBySku(request.sku())
                .filter(existing -> !existing.getId().equals(id))
                .ifPresent(existing -> {
                    throw new BadRequestException("SKU already exists: " + request.sku());
                });
        String previousImage = item.getImageUrl();
        updateItemFields(item, request);
        InventoryItem saved = itemRepository.save(item);
        if (previousImage != null && !previousImage.equals(saved.getImageUrl())) {
            deleteManagedFileIfPresent(previousImage);
        }
        auditLogService.log("INVENTORY_ITEM_UPDATED", "itemId=" + saved.getId() + " sku=" + saved.getSku());
        return toItemDto(saved);
    }

    @Transactional
    public void deleteItem(Long id) {
        InventoryItem item = itemRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Inventory item not found: " + id));
        long deletedTransactions = transactionRepository.deleteByItemId(id);
        deleteManagedFileIfPresent(item.getImageUrl());
        itemRepository.delete(item);
        auditLogService.log("INVENTORY_ITEM_DELETED",
                "itemId=" + item.getId() + " sku=" + item.getSku() + " deletedTransactions=" + deletedTransactions);
    }

    public ImageUploadResponse uploadImage(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Image file is required.");
        }
        if (file.getContentType() == null || !file.getContentType().startsWith("image/")) {
            throw new BadRequestException("Only image files are allowed.");
        }
        if (file.getSize() > 2 * 1024 * 1024) {
            throw new BadRequestException("Image must be 2MB or smaller.");
        }
        String originalName = file.getOriginalFilename() == null ? "image" : file.getOriginalFilename();
        String extension = "";
        int dotIndex = originalName.lastIndexOf(".");
        if (dotIndex >= 0 && dotIndex < originalName.length() - 1) {
            extension = originalName.substring(dotIndex).toLowerCase();
        }
        String safeExtension = extension.matches("\\.(png|jpg|jpeg|webp|gif)") ? extension : ".png";
        String generatedName = UUID.randomUUID() + safeExtension;
        Path targetPath = uploadPath.resolve(generatedName).normalize();
        try {
            Files.copy(file.getInputStream(), targetPath, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException ex) {
            throw new BadRequestException("Unable to store uploaded image.");
        }
        return new ImageUploadResponse("/uploads/" + generatedName);
    }

    @Transactional
    public StockTransactionDto createTransaction(StockTransactionRequest request) {
        InventoryItem item = itemRepository.findByIdForUpdate(request.itemId())
                .orElseThrow(() -> new ResourceNotFoundException("Inventory item not found: " + request.itemId()));

        Location fromLocation = null;
        Location toLocation = request.toLocationId() == null ? null : locationRepository.findById(request.toLocationId())
                .orElseThrow(() -> new BadRequestException("Invalid to location."));

        Location mainStore = locationRepository.findAll().stream()
                .filter(loc -> "Main Store".equalsIgnoreCase(loc.getName()))
                .findFirst()
                .orElseThrow(() -> new IllegalStateException("Main Store location is missing. Run migrations."));

        if (request.type() == StockTransactionType.IN && toLocation == null) {
            toLocation = mainStore;
        }
        if (request.type() == StockTransactionType.OUT) {
            fromLocation = mainStore;
        }
        if (request.type() == StockTransactionType.ADJUSTMENT) {
            fromLocation = mainStore;
        }
        if (request.type() == StockTransactionType.TRANSFER) {
            fromLocation = mainStore;
        }

        if (request.type() == StockTransactionType.TRANSFER) {
            if (toLocation == null) {
                throw new BadRequestException("Transfer requires a destination location.");
            }
            if (fromLocation.getId().equals(toLocation.getId())) {
                throw new BadRequestException("Destination location must be different from Main Store.");
            }
        }

        int deltaTotal = 0;
        if (request.type() == StockTransactionType.IN) {
            StockBalance toBalance = getOrCreateBalanceForUpdate(item, toLocation);
            toBalance.setQuantity(toBalance.getQuantity() + request.quantity());
            stockBalanceRepository.save(toBalance);
            deltaTotal = request.quantity();
        } else if (request.type() == StockTransactionType.OUT) {
            StockBalance fromBalance = getOrCreateBalanceForUpdate(item, fromLocation);
            int nextQty = fromBalance.getQuantity() - request.quantity();
            if (nextQty < 0) {
                throw new BadRequestException("Insufficient stock at location for item SKU " + item.getSku());
            }
            fromBalance.setQuantity(nextQty);
            stockBalanceRepository.save(fromBalance);
            deltaTotal = -request.quantity();
        } else if (request.type() == StockTransactionType.ADJUSTMENT) {
            StockBalance balance = getOrCreateBalanceForUpdate(item, fromLocation);
            int nextQty = request.quantity();
            if (nextQty < 0) {
                throw new BadRequestException("Adjusted quantity cannot be negative.");
            }
            deltaTotal = nextQty - balance.getQuantity();
            balance.setQuantity(nextQty);
            stockBalanceRepository.save(balance);
        } else if (request.type() == StockTransactionType.TRANSFER) {
            StockBalance fromBalance = getOrCreateBalanceForUpdate(item, fromLocation);
            int fromNext = fromBalance.getQuantity() - request.quantity();
            if (fromNext < 0) {
                throw new BadRequestException("Insufficient stock at location for item SKU " + item.getSku());
            }
            StockBalance toBalance = getOrCreateBalanceForUpdate(item, toLocation);
            fromBalance.setQuantity(fromNext);
            toBalance.setQuantity(toBalance.getQuantity() + request.quantity());
            stockBalanceRepository.save(fromBalance);
            stockBalanceRepository.save(toBalance);
        } else {
            throw new BadRequestException("Unsupported transaction type");
        }

        item.setQuantityOnHand(Math.max(0, item.getQuantityOnHand() + deltaTotal));
        itemRepository.save(item);

        StockTransaction transaction = new StockTransaction();
        transaction.setItem(item);
        transaction.setType(request.type());
        transaction.setQuantity(request.quantity());
        transaction.setNote(request.note());
        transaction.setReference(request.reference());
        transaction.setFromLocation(fromLocation);
        transaction.setToLocation(toLocation);
        StockTransaction saved = transactionRepository.save(transaction);

        auditLogService.log("INVENTORY_TRANSACTION_CREATED",
                "itemId=" + item.getId() + " type=" + request.type() + " quantity=" + request.quantity());
        return toTransactionDto(saved);
    }

    public List<StockTransactionDto> getItemTransactions(Long itemId, int page, int size) {
        if (!itemRepository.existsById(itemId)) {
            throw new ResourceNotFoundException("Inventory item not found: " + itemId);
        }
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(size, 1), 100);
        return transactionRepository
                .findByItemIdOrderByPerformedAtDesc(
                        itemId,
                        PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "performedAt")))
                .stream()
                .map(this::toTransactionDto)
                .toList();
    }

    public List<InventoryItemDto> getLowStockItems() {
        return itemRepository.findAll().stream()
                .filter(item -> item.getQuantityOnHand() <= item.getReorderLevel())
                .map(this::toItemDto)
                .toList();
    }

    public StockSummaryDto getStockSummary() {
        List<InventoryItem> items = itemRepository.findAll();
        long totalItems = items.size();
        long lowStockItems = items.stream()
                .filter(item -> item.getQuantityOnHand() <= item.getReorderLevel())
                .count();
        long totalQuantity = items.stream()
                .mapToLong(InventoryItem::getQuantityOnHand)
                .sum();
        BigDecimal totalValue = items.stream()
                .map(item -> item.getUnitPrice().multiply(BigDecimal.valueOf(item.getQuantityOnHand())))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return new StockSummaryDto(totalItems, lowStockItems, totalQuantity, totalValue);
    }

    public List<StockTransactionDto> getMovementReport(Instant from, Instant to, StockTransactionType type, int page, int size) {
        if (from == null || to == null || from.isAfter(to)) {
            throw new BadRequestException("Invalid date range. Expected from <= to.");
        }
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(size, 1), 200);
        PageRequest pageRequest = PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "performedAt"));
        if (type == null) {
            return transactionRepository.findByPerformedAtBetweenOrderByPerformedAtDesc(from, to, pageRequest).stream()
                    .map(this::toTransactionDto)
                    .toList();
        }
        return transactionRepository.findByPerformedAtBetweenAndTypeOrderByPerformedAtDesc(from, to, type, pageRequest).stream()
                .map(this::toTransactionDto)
                .toList();
    }

    public List<MovementTrendPointDto> getMovementTrends(Instant from, Instant to) {
        if (from == null || to == null || from.isAfter(to)) {
            throw new BadRequestException("Invalid date range. Expected from <= to.");
        }
        Map<LocalDate, long[]> byDay = new TreeMap<>();
        transactionRepository.findByPerformedAtBetweenOrderByPerformedAtDesc(from, to)
                .forEach(transaction -> {
                    LocalDate day = transaction.getPerformedAt().atZone(ZoneOffset.UTC).toLocalDate();
                    long[] buckets = byDay.computeIfAbsent(day, ignored -> new long[3]);
                    if (transaction.getType() == StockTransactionType.IN) {
                        buckets[0] += transaction.getQuantity();
                    } else if (transaction.getType() == StockTransactionType.OUT) {
                        buckets[1] += transaction.getQuantity();
                    } else {
                        buckets[2] += transaction.getQuantity();
                    }
                });

        List<MovementTrendPointDto> points = new ArrayList<>();
        byDay.forEach((day, values) -> points.add(new MovementTrendPointDto(day, values[0], values[1], values[2])));
        return points;
    }

    private void updateItemFields(InventoryItem item, InventoryItemRequest request) {
        item.setSku(request.sku().trim());
        item.setName(request.name().trim());
        item.setDescription(request.description());
        item.setImageUrl(request.imageUrl());
        item.setCategory(request.category());
        item.setDepartment(request.department() == null ? Department.HOUSEKEEPING : request.department());
        item.setSupplier(request.supplier());
        item.setUnit(request.unit());
        item.setQuantityOnHand(request.quantityOnHand());
        item.setReorderLevel(request.reorderLevel());
        item.setUnitPrice(request.unitPrice());
    }

    private void deleteManagedFileIfPresent(String imageUrl) {
        if (imageUrl == null || !imageUrl.startsWith("/uploads/")) {
            return;
        }
        String filename = imageUrl.substring("/uploads/".length());
        if (filename.contains("..") || filename.contains("/") || filename.contains("\\")) {
            return;
        }
        Path filePath = uploadPath.resolve(filename).normalize();
        try {
            Files.deleteIfExists(filePath);
        } catch (IOException ignored) {
            // No-op on cleanup failure.
        }
    }

    private InventoryItemDto toItemDto(InventoryItem item) {
        return new InventoryItemDto(
                item.getId(),
                item.getSku(),
                item.getName(),
                item.getDescription(),
                item.getImageUrl(),
                item.getCategory(),
                item.getDepartment(),
                item.getSupplier(),
                item.getUnit(),
                item.getQuantityOnHand(),
                item.getReorderLevel(),
                item.getUnitPrice(),
                item.getCreatedAt(),
                item.getUpdatedAt()
        );
    }

    private StockTransactionDto toTransactionDto(StockTransaction transaction) {
        InventoryItem item = transaction.getItem();
        Location fromLocation = transaction.getFromLocation();
        Location toLocation = transaction.getToLocation();
        return new StockTransactionDto(
                transaction.getId(),
                item.getId(),
                item.getSku(),
                transaction.getType(),
                transaction.getQuantity(),
                transaction.getNote(),
                transaction.getReference(),
                fromLocation == null ? null : fromLocation.getId(),
                fromLocation == null ? null : fromLocation.getName(),
                toLocation == null ? null : toLocation.getId(),
                toLocation == null ? null : toLocation.getName(),
                transaction.getPerformedAt()
        );
    }

    private StockBalance getOrCreateBalanceForUpdate(InventoryItem item, Location location) {
        return stockBalanceRepository
                .findByItemIdAndLocationIdForUpdate(item.getId(), location.getId())
                .orElseGet(() -> {
                    StockBalance created = new StockBalance();
                    created.setItem(item);
                    created.setLocation(location);
                    created.setQuantity(0);
                    return created;
                });
    }
}
