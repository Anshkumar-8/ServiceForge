package com.serviceforge.controller;

import com.serviceforge.data.MockDataStore;
import com.serviceforge.model.JobStatus;
import com.serviceforge.model.PartReservation;
import com.serviceforge.service.PartService;
import com.serviceforge.service.JobBoardService;
import com.serviceforge.service.TechnicianAvailabilityService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

import static org.hamcrest.Matchers.allOf;
import static org.hamcrest.Matchers.containsString;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Tests against Feature 3 Definition of Done T1-T11 (pipeline/features/feature-3-release-reservation.md). */
class ReleaseReservationTest {

    private MockDataStore store;
    private PartService parts;
    private MockMvc mvc;

    @BeforeEach
    void setUp() {
        store = new MockDataStore();
        store.seed();
        parts = new PartService(store);
        mvc = MockMvcBuilders.standaloneSetup(
                new DispatchController(store, new TechnicianAvailabilityService(store), parts,
                        new JobBoardService(store)))
                .setControllerAdvice(new ApiErrorAdvice()).build();
    }

    private long reserve(String sku, long jobId, int qty) throws Exception {
        String body = mvc.perform(post("/api/parts/" + sku + "/reservations")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"jobId\":" + jobId + ",\"quantity\":" + qty + "}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return Long.parseLong(body.replaceAll(".*\"id\":(\\d+).*", "$1"));
    }

    private void assertAvailable(String sku, int expected) throws Exception {
        mvc.perform(get("/api/parts/" + sku)).andExpect(status().isOk())
                .andExpect(jsonPath("$.available").value(expected));
    }

    @Test
    void t1_releaseReturnsReservationAndRestoresStock() throws Exception {
        long n = reserve("FLT-16", 1, 2);
        assertAvailable("FLT-16", 3);
        mvc.perform(delete("/api/reservations/" + n)).andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(n)).andExpect(jsonPath("$.sku").value("FLT-16"))
                .andExpect(jsonPath("$.jobId").value(1)).andExpect(jsonPath("$.quantity").value(2));
        assertAvailable("FLT-16", 5);
    }

    @Test
    void t2_unknownIdIs404NamingIdAndStockUnchanged() throws Exception {
        reserve("FLT-16", 1, 2);
        mvc.perform(delete("/api/reservations/99999")).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value(containsString("99999")));
        assertAvailable("FLT-16", 3);
    }

    @Test
    void t3_secondReleaseIs404AndStockRestoredOnce() throws Exception {
        long n = reserve("FLT-16", 1, 2);
        mvc.perform(delete("/api/reservations/" + n)).andExpect(status().isOk());
        mvc.perform(delete("/api/reservations/" + n)).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").exists());
        assertAvailable("FLT-16", 5);
    }

    @Test
    void t4_nonNumericIdIs400() throws Exception {
        reserve("FLT-16", 1, 2);
        mvc.perform(delete("/api/reservations/abc")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").exists());
        assertAvailable("FLT-16", 3);
        mvc.perform(get("/api/reservations")).andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void t5_releasedClutchCanBeReservedByAnotherJob() throws Exception {
        long n = reserve("CMP-CLUTCH", 1, 1);
        assertAvailable("CMP-CLUTCH", 0);
        mvc.perform(delete("/api/reservations/" + n)).andExpect(status().isOk());
        reserve("CMP-CLUTCH", 2, 1);
    }

    @Test
    void t6_onlyReleasedQuantityReturns() throws Exception {
        long a = reserve("CAP-40UF", 1, 3);
        reserve("CAP-40UF", 2, 4);
        assertAvailable("CAP-40UF", 3);
        mvc.perform(delete("/api/reservations/" + a)).andExpect(status().isOk());
        assertAvailable("CAP-40UF", 6);
    }

    @Test
    void t7_cancelledJobReleaseIs200NoAvailabilityChangeAndGoneFromList() throws Exception {
        long n = reserve("FLT-16", 2, 2);
        store.findJob(2L).get().setStatus(JobStatus.CANCELLED);
        assertAvailable("FLT-16", 5);
        mvc.perform(delete("/api/reservations/" + n)).andExpect(status().isOk());
        assertAvailable("FLT-16", 5);
        mvc.perform(get("/api/reservations")).andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void t8_listEmptyThenOrderedThenAfterRelease() throws Exception {
        mvc.perform(get("/api/reservations")).andExpect(status().isOk()).andExpect(content().string("[]"));
        long a = reserve("FLT-16", 1, 1);
        long b = reserve("CTR-24V", 2, 2);
        mvc.perform(get("/api/reservations")).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].id").value(a)).andExpect(jsonPath("$[0].sku").value("FLT-16"))
                .andExpect(jsonPath("$[0].jobId").value(1)).andExpect(jsonPath("$[0].quantity").value(1))
                .andExpect(jsonPath("$[1].id").value(b)).andExpect(jsonPath("$[1].sku").value("CTR-24V"))
                .andExpect(jsonPath("$[1].jobId").value(2)).andExpect(jsonPath("$[1].quantity").value(2));
        mvc.perform(delete("/api/reservations/" + a)).andExpect(status().isOk());
        mvc.perform(get("/api/reservations")).andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(b));
    }

    @Test
    void t9_filters() throws Exception {
        reserve("FLT-16", 1, 1);
        reserve("CTR-24V", 2, 1);
        reserve("FLT-16", 2, 1);
        mvc.perform(get("/api/reservations?sku=FLT-16")).andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].sku").value("FLT-16")).andExpect(jsonPath("$[1].sku").value("FLT-16"));
        mvc.perform(get("/api/reservations?jobId=1")).andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].jobId").value(1));
        mvc.perform(get("/api/reservations?sku=NOPE")).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value(allOf(
                        containsString("known skus"), containsString("FLT-16"), containsString("CTR-24V"))));
        mvc.perform(get("/api/reservations?sku=THM-STD")).andExpect(status().isOk())
                .andExpect(content().string("[]"));
        mvc.perform(get("/api/reservations?jobId=3")).andExpect(status().isOk())
                .andExpect(content().string("[]"));
    }

    /** Releases of pre-made reservations race with new reserve attempts on the same sku. */
    private void raceReleaseVsReserve(String sku, int onHand, int releasers, int reservers) throws Exception {
        List<Long> ids = new ArrayList<>();
        for (int i = 0; i < releasers; i++) {
            ids.add(parts.reserve(sku, 1L, 1).getId());
        }
        ExecutorService pool = Executors.newFixedThreadPool(releasers + reservers + 1);
        CountDownLatch start = new CountDownLatch(1);
        AtomicInteger releaseOk = new AtomicInteger();
        AtomicInteger violations = new AtomicInteger();
        List<Future<?>> fs = new ArrayList<>();
        for (Long id : ids) {
            fs.add(pool.submit(() -> {
                start.await();
                parts.release(id);
                releaseOk.incrementAndGet();
                return null;
            }));
        }
        for (int i = 0; i < reservers; i++) {
            fs.add(pool.submit(() -> {
                start.await();
                try {
                    parts.reserve(sku, 2L, 1);
                } catch (IllegalStateException expected) {
                    // insufficient stock is a legal outcome
                }
                return null;
            }));
        }
        fs.add(pool.submit(() -> {
            start.await();
            for (int i = 0; i < 500; i++) {
                int av = (Integer) parts.getPart(sku).get("available");
                if (av < 0 || av > onHand) violations.incrementAndGet();
            }
            return null;
        }));
        start.countDown();
        for (Future<?> f : fs) f.get(20, TimeUnit.SECONDS);
        pool.shutdownNow();
        assertEquals(releasers, releaseOk.get(), "each released id succeeds exactly once");
        assertEquals(0, violations.get(), "available stayed within [0, onHand]");
        int av = (Integer) parts.getPart(sku).get("available");
        assertTrue(av >= 0 && av <= onHand);
        assertEquals(onHand, (Integer) parts.getPart(sku).get("quantityOnHand"));
        long held = parts.listReservations(sku, null).stream().mapToInt(PartReservation::getQuantity).sum();
        assertEquals(onHand - av, held, "available equals onHand minus remaining reservations");
        for (Long id : ids) {
            try {
                parts.release(id);
                throw new AssertionError("id " + id + " released twice");
            } catch (IllegalArgumentException expected) {
                // ok: already gone
            }
        }
    }

    /** Spec says 10 releasers on CTR-24V, but its seed stock is 3, so only 3 distinct x1 reservations can exist. */
    @Test
    void t10_ctr24v_threeReleasersTenReservers() throws Exception {
        for (int round = 0; round < 50; round++) {
            setUp();
            raceReleaseVsReserve("CTR-24V", 3, 3, 10);
        }
    }

    /** Literal 10 releasers vs 10 reservers, on CAP-40UF (seed 10), since CTR-24V cannot hold 10 reservations. */
    @Test
    void t10_cap40uf_tenReleasersTenReservers() throws Exception {
        for (int round = 0; round < 50; round++) {
            setUp();
            raceReleaseVsReserve("CAP-40UF", 10, 10, 10);
        }
    }

    @Test
    void t11_reserveBehaviourUnchanged() throws Exception {
        mvc.perform(post("/api/parts/CTR-24V/reservations").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"jobId\":1,\"quantity\":4}")).andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("insufficient stock for CTR-24V: requested 4, available 3"));
        mvc.perform(post("/api/parts/CTR-24V/reservations").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"jobId\":1,\"quantity\":0}")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("quantity must be at least 1"));
        mvc.perform(post("/api/parts/CTR-24V/reservations").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"jobId\":99,\"quantity\":1}")).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("No job with id 99"));
        mvc.perform(post("/api/parts/NOPE/reservations").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"jobId\":1,\"quantity\":1}")).andExpect(status().isNotFound());
        long id = reserve("CTR-24V", 1, 2);
        mvc.perform(get("/api/parts/CTR-24V")).andExpect(jsonPath("$.quantityOnHand").value(3));
        mvc.perform(delete("/api/reservations/" + id)).andExpect(status().isOk());
        mvc.perform(get("/api/parts/CTR-24V")).andExpect(jsonPath("$.quantityOnHand").value(3))
                .andExpect(jsonPath("$.available").value(3));
    }
}
