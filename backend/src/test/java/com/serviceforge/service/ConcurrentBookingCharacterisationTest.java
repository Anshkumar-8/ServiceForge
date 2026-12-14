package com.serviceforge.service;

import com.serviceforge.data.MockDataStore;
import com.serviceforge.model.Job;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.BrokenBarrierException;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * T-12, AC-2.10, ADR-007. CHARACTERISATION test, committed outside the 127-test baseline.
 *
 * It records what the legacy does, it does not assert a fix: {@code bookJob} reads the technician's jobs, decides,
 * and only then saves, with no lock between the check and the save and none in {@code MockDataStore#save}.
 * Two bookings of the same window for one technician can therefore both pass the check and both be stored.
 *
 * The race is made deterministic without touching production code: a store subclass parks each caller inside the
 * read ({@code getJobsForTechnician}) until both callers have read, so both decide on the same snapshot. If a lock
 * were ever added around check-and-save, the second caller could not reach the read while the first holds it; the
 * barrier would time out and exactly one booking would win. That is the day this test is expected to fail and must
 * be rewritten together with AC-2.10 by a person (book-job.md BJ-IF-FIX).
 */
class ConcurrentBookingCharacterisationTest {

    private static final long TECHNICIAN = 1L;

    /** Parks the first two readers of a technician's jobs until both have read, or 3 seconds pass. */
    private static final class RendezvousStore extends MockDataStore {
        private final CyclicBarrier barrier = new CyclicBarrier(2);
        private volatile boolean armed = false;

        void arm() {
            armed = true;
        }

        void disarm() {
            armed = false;
        }

        @Override
        public List<Job> getJobsForTechnician(Long technicianId) {
            List<Job> snapshot = new ArrayList<>(super.getJobsForTechnician(technicianId));
            if (armed) {
                try {
                    barrier.await(3, TimeUnit.SECONDS);
                } catch (TimeoutException | BrokenBarrierException e) {
                    // The other caller never arrived (it was held out): behave like a serialised run.
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                }
            }
            return snapshot;
        }
    }

    // Technician 1 has seed jobs 09:00-11:00 and 14:00-15:30 today; 12:00-13:00 clears both buffers.
    private static LocalDateTime at(int hour) {
        return LocalDateTime.now().withHour(hour).withMinute(0).withSecond(0).withNano(0);
    }

    @Test
    void controlSequentialSecondBookingOfTheSameWindowIsRefusedWith409Semantics() {
        MockDataStore store = new MockDataStore();
        store.seed();
        TechnicianAvailabilityService service = new TechnicianAvailabilityService(store);

        service.bookJob(TECHNICIAN, "First", at(12), at(13));
        assertThrows(IllegalStateException.class, () -> service.bookJob(TECHNICIAN, "Second", at(12), at(13)));
        assertEquals(3, store.getJobsForTechnician(TECHNICIAN).size());
    }

    @Test
    void legacyBehaviourTwoSimultaneousBookingsOfTheSameWindowBothSucceedAndBothAreStored() throws Exception {
        RendezvousStore store = new RendezvousStore();
        store.seed();
        TechnicianAvailabilityService service = new TechnicianAvailabilityService(store);
        store.arm();

        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            Future<Job> a = pool.submit(() -> service.bookJob(TECHNICIAN, "Caller A", at(12), at(13)));
            Future<Job> b = pool.submit(() -> service.bookJob(TECHNICIAN, "Caller B", at(12), at(13)));
            Job jobA = a.get(10, TimeUnit.SECONDS);
            Job jobB = b.get(10, TimeUnit.SECONDS);

            // Recorded legacy outcome (ADR-007): no 409 for either caller, two overlapping jobs stored.
            assertTrue(jobA.getId() != null && jobB.getId() != null);
            assertTrue(!jobA.getId().equals(jobB.getId()));
            store.disarm();
            List<Job> stored = store.getJobsForTechnician(TECHNICIAN);
            long sameWindow = stored.stream()
                    .filter(j -> j.getStartTime().equals(at(12)) && j.getEndTime().equals(at(13)))
                    .count();
            assertEquals(2, sameWindow, "legacy admits two jobs for the same technician and window");
            assertEquals(4, stored.size());
        } finally {
            pool.shutdownNow();
        }
    }
}
