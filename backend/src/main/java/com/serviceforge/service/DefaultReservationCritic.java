package com.serviceforge.service;

import com.serviceforge.data.MockDataStore;
import com.serviceforge.model.Job;
import com.serviceforge.model.JobStatus;
import com.serviceforge.model.PartReservation;
import com.serviceforge.model.ReservationStatus;
import org.springframework.stereotype.Component;

/**
 * Backend rule check, not an AI model. Looks at data only: job still SCHEDULED, quantity positive, available stock
 * not negative, reservation still HELD. It never reads reservation notes.
 */
@Component
public class DefaultReservationCritic implements ReservationCritic {

    private final MockDataStore dataStore;

    public DefaultReservationCritic(MockDataStore dataStore) {
        this.dataStore = dataStore;
    }

    @Override
    public CriticVerdict review(PartReservation r, int availableForPart) {
        if (r.getStatus() != ReservationStatus.HELD) {
            return CriticVerdict.reject("reservation is " + r.getStatus() + ", not HELD");
        }
        Job job = dataStore.findJob(r.getJobId()).orElse(null);
        if (job == null || job.getStatus() != JobStatus.SCHEDULED) {
            return CriticVerdict.reject("job " + r.getJobId() + " is "
                    + (job == null ? "missing" : job.getStatus()) + "; only SCHEDULED jobs keep parts");
        }
        if (r.getQuantity() < 1) {
            return CriticVerdict.reject("quantity must be positive");
        }
        if (availableForPart < 0) {
            return CriticVerdict.reject("stock would be oversubscribed");
        }
        return CriticVerdict.approve();
    }
}
