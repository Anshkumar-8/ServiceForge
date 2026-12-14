package com.serviceforge.data;

import com.serviceforge.model.Job;
import com.serviceforge.model.JobStatus;
import com.serviceforge.model.Part;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class MockDataStoreTest {
    private MockDataStore store;

    @BeforeEach
    void setUp() {
        store = new MockDataStore();
        store.seed();
    }

    @Test
    void returnedJobSnapshotDoesNotChangeAfterLaterSave() {
        List<Job> snapshot = store.getAllJobs();
        int originalSize = snapshot.size();
        LocalDateTime start = LocalDateTime.now().plusDays(1);
        store.save(new Job(store.nextJobId(), 3L, "Snapshot Test", start,
                start.plusHours(1), JobStatus.SCHEDULED));
        assertEquals(originalSize, snapshot.size());
    }

    @Test
    void returnedPartsSnapshotCannotBeMutated() {
        List<Part> snapshot = store.getAllParts();
        assertThrows(UnsupportedOperationException.class,
                () -> snapshot.remove(0));
    }
}
