package com.serviceforge.controller;

import com.serviceforge.dto.ApiError;
import com.serviceforge.dto.ReserveRequest;
import com.serviceforge.service.CriticUnavailableException;
import com.serviceforge.service.InvalidBookingException;
import com.serviceforge.service.PartService;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/**
 * Feature 2 endpoints: job-scoped reserve, confirm, release (status change). Kept apart from DispatchController.
 * Error mapping: InvalidBookingException/malformed JSON -> 400, IllegalArgumentException -> 404,
 * IllegalStateException -> 409, CriticUnavailableException -> 503. All bodies are ApiError.
 * The handlers below are local to this controller, so other controllers' behaviour is unchanged.
 */
@RestController
public class ReservationController {

    private final PartService partService;

    public ReservationController(PartService partService) {
        this.partService = partService;
    }

    @PostMapping("/api/jobs/{jobId}/reservations")
    public ResponseEntity<?> reserve(@PathVariable Long jobId, @RequestBody ReserveRequest request) {
        return ResponseEntity.status(201).body(partService.reserveForJob(jobId, request));
    }

    @PostMapping("/api/reservations/{id}/confirm")
    public ResponseEntity<?> confirm(@PathVariable Long id) {
        return ResponseEntity.ok(partService.confirm(id));
    }

    /** Status change to RELEASED; distinct from DELETE /api/reservations/{id}, which removes the row (Feature 3). */
    @PostMapping("/api/reservations/{id}/release")
    public ResponseEntity<?> release(@PathVariable Long id) {
        return ResponseEntity.ok(partService.releaseHold(id));
    }

    @ExceptionHandler({InvalidBookingException.class, HttpMessageNotReadableException.class,
            org.springframework.web.method.annotation.MethodArgumentTypeMismatchException.class})
    public ResponseEntity<ApiError> badRequest(Exception e) {
        String message = e instanceof InvalidBookingException ? e.getMessage()
                : e instanceof HttpMessageNotReadableException ? "request body is missing or is not valid JSON"
                : "path id must be a number";
        return ResponseEntity.status(400).body(new ApiError(message));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ApiError> notFound(IllegalArgumentException e) {
        return ResponseEntity.status(404).body(new ApiError(e.getMessage()));
    }

    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<ApiError> conflict(IllegalStateException e) {
        return ResponseEntity.status(409).body(new ApiError(e.getMessage()));
    }

    @ExceptionHandler(CriticUnavailableException.class)
    public ResponseEntity<ApiError> criticUnavailable(CriticUnavailableException e) {
        return ResponseEntity.status(503).body(new ApiError(e.getMessage()));
    }
}
