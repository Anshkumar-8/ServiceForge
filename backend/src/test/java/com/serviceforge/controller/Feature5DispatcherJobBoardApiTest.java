package com.serviceforge.controller;

import com.serviceforge.data.MockDataStore;
import com.serviceforge.model.Job;
import com.serviceforge.model.JobStatus;
import com.serviceforge.service.PartService;
import com.serviceforge.service.JobBoardService;
import com.serviceforge.service.TechnicianAvailabilityService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.LocalDateTime;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class Feature5DispatcherJobBoardApiTest {

    private MockDataStore store;
    private MockMvc mvc;

    @BeforeEach
    void setUp() {
        store = new MockDataStore();
        store.seed();
        mvc = MockMvcBuilders.standaloneSetup(new DispatchController(
                store,
                new TechnicianAvailabilityService(store),
                new PartService(store),
                new JobBoardService(store)))
                .setControllerAdvice(new ApiErrorAdvice()).build();
    }

    @Test
    void ac52_noFiltersReturnsReadOnlyRowsWithTechnicianNames() throws Exception {
        mvc.perform(get("/api/jobs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(3))
                .andExpect(jsonPath("$[0].customerName").value("Acme Corp"))
                .andExpect(jsonPath("$[0].technicianName").value("Jordan Reyes"))
                .andExpect(jsonPath("$[0].status").value("SCHEDULED"))
                .andExpect(jsonPath("$[0].startTime").exists())
                .andExpect(jsonPath("$[0].endTime").exists());
    }

    @Test
    void ac53_dateFilterMatchesLocalStartDate() throws Exception {
        String date = store.getAllJobs().get(0).getStartTime().toLocalDate().toString();
        store.save(new Job(4L, 1L, "Next-day service", LocalDateTime.parse(date + "T09:00:00").plusDays(1),
                LocalDateTime.parse(date + "T10:00:00").plusDays(1), JobStatus.SCHEDULED));
        mvc.perform(get("/api/jobs").param("date", date))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(3))
                .andExpect(jsonPath("$[?(@.customerName=='Next-day service')]").doesNotExist());
    }

    @Test
    void ac54_statusFilterMatchesExactStatus() throws Exception {
        store.findJob(1L).orElseThrow().setStatus(JobStatus.CANCELLED);
        mvc.perform(get("/api/jobs").param("status", "CANCELLED"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].customerName").value("Acme Corp"));
    }

    @Test
    void ac55_combinedFiltersApplyTogether() throws Exception {
        String date = store.getAllJobs().get(0).getStartTime().toLocalDate().toString();
        mvc.perform(get("/api/jobs").param("date", date).param("status", "COMPLETED"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void ac57_emptyFilterResultReturns200EmptyList() throws Exception {
        mvc.perform(get("/api/jobs").param("date", "2099-01-01"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void ac510_invalidDateAndStatusReturnApiError() throws Exception {
        mvc.perform(get("/api/jobs").param("date", "2026-02-30"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("date must use YYYY-MM-DD"));
        mvc.perform(get("/api/jobs").param("status", "OPEN"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("status must be SCHEDULED, COMPLETED, or CANCELLED"));
    }

    @Test
    void ac59_andContractReadOnlyMethodsAreNotProvidedOnJobBoardRoute() throws Exception {
        mvc.perform(post("/api/jobs")).andExpect(status().isMethodNotAllowed());
    }
}
