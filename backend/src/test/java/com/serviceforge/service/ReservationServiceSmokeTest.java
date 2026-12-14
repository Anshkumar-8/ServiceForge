package com.serviceforge.service;

import com.serviceforge.controller.ApiErrorAdvice;
import com.serviceforge.controller.ReservationController;
import com.serviceforge.data.MockDataStore;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Developer smoke test only: reserve (job-scoped) -> confirm -> release. The full R1-R35 suite is the tester's. */
class ReservationServiceSmokeTest {

    @Test
    void reserveConfirmReleaseHappyPath() throws Exception {
        MockDataStore store = new MockDataStore();
        store.seed();
        MockMvc mvc = MockMvcBuilders.standaloneSetup(new ReservationController(new PartService(store)))
                .setControllerAdvice(new ApiErrorAdvice()).build();

        mvc.perform(post("/api/jobs/1/reservations").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"requestId\":\"r1\",\"user\":\"Sam\",\"items\":[{\"partId\":1,\"quantity\":4}]}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("HELD"))
                .andExpect(jsonPath("$.reservations[0].id").value(1));
        mvc.perform(post("/api/reservations/1/confirm")).andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CONFIRMED"));
        mvc.perform(post("/api/reservations/1/release")).andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("RELEASED"));
        mvc.perform(post("/api/reservations/1/confirm")).andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").exists());
    }
}
