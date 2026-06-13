package com.hydrodesk.mapper;

import com.hydrodesk.dto.DispatchDtos.JobResponse;
import com.hydrodesk.dto.DispatchDtos.ScheduleRequest;
import com.hydrodesk.dto.DispatchDtos.TechnicianAssignment;
import com.hydrodesk.entity.Customer;
import com.hydrodesk.entity.DomainEnums.ServiceRequestStatus;
import com.hydrodesk.entity.Job;
import com.hydrodesk.entity.ServiceRequest;
import com.hydrodesk.entity.TechnicianProfile;
import org.springframework.stereotype.Component;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.Comparator;

@Component
public class JobMapper {

    public Job fromSchedule(ServiceRequest request, List<TechnicianProfile> technicians, ScheduleRequest schedule) {
        Job job = new Job();
        job.setServiceRequest(request);
        job.setInstallation(request.getInstallation());
        job.setTechnicians(new LinkedHashSet<>(technicians));
        job.setScheduledStart(schedule.scheduledStart());
        job.setScheduledEnd(schedule.scheduledEnd());
        job.setStatus(ServiceRequestStatus.SCHEDULED);
        return job;
    }

    public JobResponse toResponse(Job job) {
        ServiceRequest request = job.getServiceRequest();
        Customer customer = request.getCustomer();
        return new JobResponse(
                job.getId(),
                request.getId(),
                customer.getId(),
                displayName(customer),
                job.getInstallation() == null ? null : job.getInstallation().getId(),
                request.getType(),
                technicianAssignments(job.getTechnicians()),
                job.getScheduledStart(),
                job.getScheduledEnd(),
                request.getStatus()
        );
    }

    private List<TechnicianAssignment> technicianAssignments(Set<TechnicianProfile> technicians) {
        return technicians.stream()
                .sorted(Comparator.comparing(TechnicianProfile::getId))
                .map(technician -> new TechnicianAssignment(
                        technician.getId(),
                        technician.getUser().getDisplayName(),
                        technician.getSeniority()
                ))
                .toList();
    }

    private String displayName(Customer customer) {
        return customer.getCompanyName() != null ? customer.getCompanyName() : customer.getFullName();
    }
}
