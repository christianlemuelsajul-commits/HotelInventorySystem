package com.example.inventorysystem.controller;

import com.example.inventorysystem.dto.InventoryItemDto;
import com.example.inventorysystem.dto.InventoryItemRequest;
import com.example.inventorysystem.dto.ImageUploadResponse;
import com.example.inventorysystem.dto.MovementTrendPointDto;
import com.example.inventorysystem.dto.StockSummaryDto;
import com.example.inventorysystem.dto.StockTransactionDto;
import com.example.inventorysystem.dto.StockTransactionRequest;
import com.example.inventorysystem.entity.StockTransactionType;
import com.example.inventorysystem.service.InventoryService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.net.URI;
import java.time.Instant;
import java.util.List;

@RestController
@RequestMapping("/api/inventory")
@CrossOrigin(originPatterns = "http://localhost:*", allowCredentials = "true")
@Validated
public class InventoryController {
    private final InventoryService inventoryService;

    public InventoryController(InventoryService inventoryService) {
        this.inventoryService = inventoryService;
    }

    @PostMapping("/items")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<InventoryItemDto> createItem(@Valid @RequestBody InventoryItemRequest request) {
        InventoryItemDto created = inventoryService.createItem(request);
        return ResponseEntity.created(URI.create("/api/inventory/items/" + created.id())).body(created);
    }

    @PostMapping("/items/upload-image")
    @PreAuthorize("hasRole('ADMIN')")
    public ImageUploadResponse uploadItemImage(@RequestParam("file") MultipartFile file) {
        return inventoryService.uploadImage(file);
    }

    @GetMapping("/items")
    @PreAuthorize("hasAnyRole('USER','ADMIN')")
    public List<InventoryItemDto> getItems(@RequestParam(defaultValue = "0") @Min(0) int page,
                                           @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size,
                                           @RequestParam(required = false) String keyword) {
        return inventoryService.getItems(page, size, keyword);
    }

    @GetMapping("/items/{id}")
    @PreAuthorize("hasAnyRole('USER','ADMIN')")
    public InventoryItemDto getItem(@PathVariable Long id) {
        return inventoryService.getItemById(id);
    }

    @PutMapping("/items/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public InventoryItemDto updateItem(@PathVariable Long id, @Valid @RequestBody InventoryItemRequest request) {
        return inventoryService.updateItem(id, request);
    }

    @DeleteMapping("/items/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteItem(@PathVariable Long id) {
        inventoryService.deleteItem(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/transactions")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<StockTransactionDto> createTransaction(@Valid @RequestBody StockTransactionRequest request) {
        StockTransactionDto created = inventoryService.createTransaction(request);
        return ResponseEntity.created(URI.create("/api/inventory/transactions/" + created.id())).body(created);
    }

    @GetMapping("/items/{id}/transactions")
    @PreAuthorize("hasAnyRole('USER','ADMIN')")
    public List<StockTransactionDto> getTransactionsByItem(@PathVariable Long id,
                                                           @RequestParam(defaultValue = "0") @Min(0) int page,
                                                           @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return inventoryService.getItemTransactions(id, page, size);
    }

    @GetMapping("/alerts/low-stock")
    @PreAuthorize("hasAnyRole('USER','ADMIN')")
    public List<InventoryItemDto> getLowStockAlerts() {
        return inventoryService.getLowStockItems();
    }

    @GetMapping("/reports/stock-summary")
    @PreAuthorize("hasAnyRole('USER','ADMIN')")
    public StockSummaryDto getStockSummary() {
        return inventoryService.getStockSummary();
    }

    @GetMapping("/reports/movement")
    @PreAuthorize("hasAnyRole('USER','ADMIN')")
    public List<StockTransactionDto> getMovementReport(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant to,
            @RequestParam(required = false) StockTransactionType type,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "50") @Min(1) @Max(200) int size
    ) {
        return inventoryService.getMovementReport(from, to, type, page, size);
    }

    @GetMapping("/reports/movement-trends")
    @PreAuthorize("hasAnyRole('USER','ADMIN')")
    public List<MovementTrendPointDto> getMovementTrends(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant to
    ) {
        return inventoryService.getMovementTrends(from, to);
    }
}
