package com.serviceforge.service;

import com.serviceforge.data.MockDataStore;
import com.serviceforge.dto.JobBoardRow;
import com.serviceforge.model.Job;
import com.serviceforge.model.JobStatus;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class JobBoardService {

    private final MockDataStore dataStore;

    public JobBoardService(MockDataStore dataStore) {
        this.dataStore = dataStore;
    }

    public List<JobBoardRow> listJobs(LocalDate date, JobStatus status) {
        return dataStore.getAllJobs().stream()
                .filter(job -> date == null || job.getStartTime().toLocalDate().equals(date))
                .filter(job -> status == null || job.getStatus() == status)
                .sorted(Comparator.comparing(Job::getStartTime).thenComparing(Job::getId))
                .map(this::toRow)
                .collect(Collectors.toList());
    }

    private JobBoardRow toRow(Job job) {
        String technicianName = dataStore.findTechnician(job.getTechnicianId())
                .map(technician -> technician.getName())
                .orElse("Unknown technician");
        return new JobBoardRow(job.getId(), job.getCustomerName(), technicianName,
                job.getStartTime(), job.getEndTime(), job.getStatus());
    }
}
