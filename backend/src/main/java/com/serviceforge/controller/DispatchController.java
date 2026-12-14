package com.serviceforge.controller;

import com.serviceforge.data.MockDataStore;
import com.serviceforge.dto.ApiError;
import com.serviceforge.model.JobStatus;
import com.serviceforge.service.InvalidBookingException;
import com.serviceforge.service.JobBoardService;
import com.serviceforge.service.PartService;
import com.serviceforge.service.TechnicianAvailabilityService;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeParseException;
import java.util.LinkedHashMap;
import java.util.Map;

/** The four read/reserve operations exposed to the MCP dispatcher server. */
@RestController
public class DispatchController {

    private final TechnicianAvailabilityService availabilityService;
    private final PartService partService;
    private final JobBoardService jobBoardService;

    // The MockDataStore parameter is kept only because the baseline tests construct the controller with four
    // arguments (X6, decision recorded in pipeline/decisions/migration-java21-react-decisions.md). It is not read.
    public DispatchController(MockDataStore dataStore, TechnicianAvailabilityService availabilityService,
                              PartService partService, JobBoardService jobBoardService) {
        this.availabilityService = availabilityService;
        this.partService = partService;
        this.jobBoardService = jobBoardService;
    }

    @GetMapping("/api/jobs")
    public ResponseEntity<?> getJobs(@RequestParam(required = false) String date,
                                     @RequestParam(required = false) String status) {
        LocalDate parsedDate = null;
        if (date != null) {
            if (!date.matches("[0-9]{4}-[0-9]{2}-[0-9]{2}")) {
                return ResponseEntity.status(400).body(new ApiError("date must use YYYY-MM-DD"));
            }
            try {
                parsedDate = LocalDate.parse(date);
            } catch (DateTimeParseException e) {
                return ResponseEntity.status(400).body(new ApiError("date must use YYYY-MM-DD"));
            }
        }

        JobStatus parsedStatus = null;
        if (status != null) {
            try {
                parsedStatus = JobStatus.valueOf(status);
            } catch (IllegalArgumentException e) {
                return ResponseEntity.status(400).body(new ApiError("status must be SCHEDULED, COMPLETED, or CANCELLED"));
            }
        }

        return ResponseEntity.ok(jobBoardService.listJobs(parsedDate, parsedStatus));
    }

    /** start and end are ISO local date-times, e.g. 2026-12-02T14:00:00. */
    @GetMapping("/api/technicians/{id}/availability")
    public ResponseEntity<?> getAvailability(@PathVariable Long id, @RequestParam String start,
                                             @RequestParam String end) {
        try {
            boolean free = availabilityService.isAvailable(id, LocalDateTime.parse(start), LocalDateTime.parse(end));
            Map<String, Object> body = new LinkedHashMap<>();
            body.put("technicianId", id);
            body.put("start", start);
            body.put("end", end);
            body.put("available", free);
            body.put("travelBufferMinutes", TechnicianAvailabilityService.TRAVEL_BUFFER_MINUTES);
            return ResponseEntity.ok(body);
        } catch (DateTimeParseException e) {
            return ResponseEntity.status(400).body(new ApiError("start and end must be ISO date-times like 2026-12-02T14:00:00"));
        } catch (InvalidBookingException e) {
            return ResponseEntity.status(400).body(new ApiError(e.getMessage()));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(404).body(new ApiError(e.getMessage()));
        }
    }

    @GetMapping("/api/parts")
    public ResponseEntity<?> getParts() {
        return ResponseEntity.ok(partService.listParts());
    }

    /**
     * Feature 4: parts with available <= threshold. threshold is taken as an optional string so every bad form
     * (missing, empty, signed, decimal, repeated, overflow) yields our ApiError 400. The raw value is never echoed.
     */
    @GetMapping("/api/parts/low-stock")
    public ResponseEntity<?> getLowStockParts(@RequestParam(required = false) String threshold) {
        final String problem = "threshold is required and must be a whole number from 0 to " + Integer.MAX_VALUE;
        if (threshold == null || !threshold.matches("[0-9]+")) {
            return ResponseEntity.status(400).body(new ApiError(problem));
        }
        int parsed;
        try {
            parsed = Integer.parseInt(threshold);
        } catch (NumberFormatException e) {
            return ResponseEntity.status(400).body(new ApiError(problem));
        }
        try {
            return ResponseEntity.ok(partService.listLowStock(parsed));
        } catch (InvalidBookingException e) {
            return ResponseEntity.status(400).body(new ApiError(e.getMessage()));
        }
    }

    @GetMapping("/api/parts/{sku}")
    public ResponseEntity<?> getPart(@PathVariable String sku) {
        try {
            return ResponseEntity.ok(partService.getPart(sku));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(404).body(new ApiError(e.getMessage()));
        }
    }

    @PostMapping("/api/parts/{sku}/reservations")
    public ResponseEntity<?> reservePart(@PathVariable String sku, @RequestBody Map<String, Object> body) {
        try {
            Long jobId = body.get("jobId") instanceof Number ? ((Number) body.get("jobId")).longValue() : null;
            Integer quantity = body.get("quantity") instanceof Number ? ((Number) body.get("quantity")).intValue() : null;
            return ResponseEntity.status(201).body(partService.reserve(sku, jobId, quantity, true));
        } catch (InvalidBookingException e) {
            return ResponseEntity.status(400).body(new ApiError(e.getMessage()));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(404).body(new ApiError(e.getMessage()));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(409).body(new ApiError(e.getMessage()));
        }
    }

    /** A missing or malformed JSON body on the sku route must also answer with an ApiError (R29). */
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ApiError> unreadableBody(HttpMessageNotReadableException e) {
        return ResponseEntity.status(400).body(new ApiError("request body is missing or is not valid JSON"));
    }

    @GetMapping("/api/reservations")
    public ResponseEntity<?> listReservations(@RequestParam(required = false) String sku,
                                              @RequestParam(required = false) Long jobId) {
        try {
            return ResponseEntity.ok(partService.listReservations(sku, jobId));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(404).body(new ApiError(e.getMessage()));
        }
    }

    /** Id is taken as a string so a non-numeric id yields our ApiError 400 rather than a framework error. */
    @DeleteMapping("/api/reservations/{id}")
    public ResponseEntity<?> releaseReservation(@PathVariable String id) {
        Long reservationId;
        try {
            reservationId = Long.valueOf(id);
        } catch (NumberFormatException e) {
            return ResponseEntity.status(400).body(new ApiError("reservation id must be a number, got '" + id + "'"));
        }
        try {
            return ResponseEntity.ok(partService.release(reservationId));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(404).body(new ApiError(e.getMessage()));
        }
    }
}
