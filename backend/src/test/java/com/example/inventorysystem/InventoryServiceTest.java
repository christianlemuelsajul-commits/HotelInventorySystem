package com.example.inventorysystem;

import com.example.inventorysystem.dto.StockTransactionDto;
import com.example.inventorysystem.dto.StockTransactionRequest;
import com.example.inventorysystem.entity.InventoryItem;
import com.example.inventorysystem.entity.StockTransaction;
import com.example.inventorysystem.entity.StockTransactionType;
import com.example.inventorysystem.exception.BadRequestException;
import com.example.inventorysystem.repository.InventoryItemRepository;
import com.example.inventorysystem.repository.StockTransactionRepository;
import com.example.inventorysystem.security.AuditLogService;
import com.example.inventorysystem.service.InventoryService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class InventoryServiceTest {

    @Mock
    private InventoryItemRepository itemRepository;
    @Mock
    private StockTransactionRepository transactionRepository;
    @Mock
    private AuditLogService auditLogService;

    private InventoryService inventoryService;

    @BeforeEach
    void setUp() {
        inventoryService = new InventoryService(itemRepository, transactionRepository, auditLogService, "target/test-uploads-unit");
    }

    @Test
    void outTransactionShouldFailWhenStockWouldBeNegative() {
        InventoryItem item = buildItem(1L, "SKU-1", 2, 5);
        when(itemRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(item));

        StockTransactionRequest request = new StockTransactionRequest(1L, StockTransactionType.OUT, 3, "sell");

        assertThatThrownBy(() -> inventoryService.createTransaction(request))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Insufficient stock");

        verify(transactionRepository, never()).save(any(StockTransaction.class));
    }

    @Test
    void inTransactionShouldUpdateStockWithoutTaskCreation() {
        InventoryItem item = buildItem(2L, "SKU-2", 0, 3);
        when(itemRepository.findByIdForUpdate(2L)).thenReturn(Optional.of(item));
        when(itemRepository.save(any(InventoryItem.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(transactionRepository.save(any(StockTransaction.class))).thenAnswer(invocation -> {
            StockTransaction tx = invocation.getArgument(0);
            tx.setItem(item);
            return tx;
        });

        StockTransactionDto dto = inventoryService.createTransaction(
                new StockTransactionRequest(2L, StockTransactionType.IN, 2, "restock")
        );

        assertThat(dto.itemId()).isEqualTo(2L);
        assertThat(item.getQuantityOnHand()).isEqualTo(2);
    }

    @Test
    void movementTrendsShouldAggregateByDayAndType() {
        StockTransaction tx1 = buildTransaction(1L, StockTransactionType.IN, 5, Instant.parse("2026-04-12T10:00:00Z"));
        StockTransaction tx2 = buildTransaction(1L, StockTransactionType.OUT, 2, Instant.parse("2026-04-12T12:00:00Z"));
        StockTransaction tx3 = buildTransaction(1L, StockTransactionType.ADJUSTMENT, 7, Instant.parse("2026-04-13T09:00:00Z"));
        when(transactionRepository.findByPerformedAtBetweenOrderByPerformedAtDesc(any(), any()))
                .thenReturn(java.util.List.of(tx3, tx2, tx1));

        var trends = inventoryService.getMovementTrends(
                Instant.parse("2026-04-12T00:00:00Z"),
                Instant.parse("2026-04-14T00:00:00Z")
        );

        assertThat(trends).hasSize(2);
        assertThat(trends.get(0).stockInQuantity()).isEqualTo(5);
        assertThat(trends.get(0).stockOutQuantity()).isEqualTo(2);
        assertThat(trends.get(1).adjustmentQuantity()).isEqualTo(7);
    }

    private InventoryItem buildItem(Long id, String sku, int qty, int reorderLevel) {
        InventoryItem item = new InventoryItem();
        item.setId(id);
        item.setSku(sku);
        item.setName("Item " + sku);
        item.setQuantityOnHand(qty);
        item.setReorderLevel(reorderLevel);
        item.setUnitPrice(BigDecimal.ONE);
        return item;
    }

    private StockTransaction buildTransaction(Long itemId, StockTransactionType type, int qty, Instant performedAt) {
        InventoryItem item = buildItem(itemId, "SKU-" + itemId, 10, 2);
        StockTransaction tx = new StockTransaction();
        tx.setItem(item);
        tx.setType(type);
        tx.setQuantity(qty);
        tx.setNote("note");
        return txWithTime(tx, performedAt);
    }

    private StockTransaction txWithTime(StockTransaction tx, Instant performedAt) {
        try {
            var field = StockTransaction.class.getDeclaredField("performedAt");
            field.setAccessible(true);
            field.set(tx, performedAt);
            return tx;
        } catch (ReflectiveOperationException ex) {
            throw new IllegalStateException(ex);
        }
    }
}
