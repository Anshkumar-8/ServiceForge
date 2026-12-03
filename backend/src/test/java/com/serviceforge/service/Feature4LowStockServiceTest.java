package com.serviceforge.service;

import com.serviceforge.data.MockDataStore;
import com.serviceforge.model.Part;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Feature 4 service-level checks: L10 negative backstop (decision D3), L1/L5 ordering and L12 empty result. */
class Feature4LowStockServiceTest {

    private MockDataStore store;
    private PartService parts;

    @BeforeEach
    void setUp() {
        store = new MockDataStore();
        store.seed();
        parts = new PartService(store);
    }

    @Test
    void l10_serviceRejectsNegativeThresholdWithInvalidBookingException() {
        InvalidBookingException e = assertThrows(InvalidBookingException.class, () -> parts.listLowStock(-1));
        assertTrue(e.getMessage().contains("threshold"));
        assertThrows(InvalidBookingException.class, () -> parts.listLowStock(Integer.MIN_VALUE));
    }

    @Test
    void l10_negativeBackstopChangesNothing() {
        List<Map<String, Object>> before = parts.listParts();
        assertThrows(InvalidBookingException.class, () -> parts.listLowStock(-5));
        assertEquals(before, parts.listParts());
    }

    @Test
    void l1_l5_serviceOrderIsAvailableThenId() {
        List<Map<String, Object>> rows = parts.listLowStock(1000);
        assertEquals(List.of("THM-STD", "CMP-CLUTCH", "CTR-24V", "FLT-16", "CAP-40UF"),
                rows.stream().map(r -> (String) r.get("sku")).toList());
    }

    @Test
    void l12_serviceReturnsEmptyListWhenAllPartsAboveThreshold() {
        MockDataStore rich = new MockDataStore() {
            private final List<Part> stocked = List.of(new Part(1L, "A-1", "Alpha", 10), new Part(2L, "B-2", "Beta", 20));

            @Override
            public List<Part> getAllParts() {
                return stocked;
            }
        };
        assertTrue(new PartService(rich).listLowStock(5).isEmpty());
    }
}
