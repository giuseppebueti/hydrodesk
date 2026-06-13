package com.hydrodesk.service;

import com.hydrodesk.audit.AuditService;
import com.hydrodesk.dto.CustomerDtos.InstallationRequest;
import com.hydrodesk.entity.Customer;
import com.hydrodesk.entity.DomainEnums.CustomerType;
import com.hydrodesk.entity.DomainEnums.InstallationType;
import com.hydrodesk.entity.Installation;
import com.hydrodesk.exception.BusinessRuleException;
import com.hydrodesk.mapper.CustomerMapper;
import com.hydrodesk.repository.AttachmentRepository;
import com.hydrodesk.repository.CustomerRepository;
import com.hydrodesk.repository.InstallationRepository;
import com.hydrodesk.repository.JobMaterialRepository;
import com.hydrodesk.repository.ReportRepository;
import com.hydrodesk.repository.SignatureRepository;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.time.LocalDate;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class InstallationServiceTest {

    private final InstallationRepository installations = mock(InstallationRepository.class);
    private final CustomerRepository customers = mock(CustomerRepository.class);
    private final ReportRepository reports = mock(ReportRepository.class);
    private final AttachmentRepository attachments = mock(AttachmentRepository.class);
    private final SignatureRepository signatures = mock(SignatureRepository.class);
    private final JobMaterialRepository materials = mock(JobMaterialRepository.class);
    private final AuditService audit = mock(AuditService.class);
    private final InstallationService service = new InstallationService(
            installations,
            customers,
            reports,
            attachments,
            signatures,
            materials,
            new CustomerMapper(),
            audit
    );

    @Test
    void createsInstallationForExistingCustomer() {
        Customer customer = customer();
        when(customers.findById(10L)).thenReturn(Optional.of(customer));
        when(installations.save(org.mockito.Mockito.any(Installation.class))).thenAnswer(invocation -> invocation.getArgument(0));

        var response = service.create(new InstallationRequest(
                10L,
                InstallationType.HEATING,
                "Vaillant",
                "Eco",
                "SN-1",
                LocalDate.of(2024, 1, 10),
                LocalDate.of(2027, 1, 10),
                "Basement",
                "Annual check",
                null
        ));

        assertThat(response.customerId()).isEqualTo(10L);
        assertThat(response.customerName()).isEqualTo("Mario Rossi");
        assertThat(response.type()).isEqualTo(InstallationType.HEATING);

        ArgumentCaptor<Installation> captor = ArgumentCaptor.forClass(Installation.class);
        verify(installations).save(captor.capture());
        assertThat(captor.getValue().getCustomer()).isSameAs(customer);
        verify(audit).record("INSTALLATION_CREATED", "Installation", null);
    }

    @Test
    void rejectsMissingCustomer() {
        when(customers.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.create(new InstallationRequest(
                99L,
                InstallationType.PLUMBING,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null
        ))).isInstanceOf(BusinessRuleException.class)
                .hasMessageContaining("Customer not found");
    }

    private Customer customer() {
        Customer customer = new Customer();
        customer.setType(CustomerType.RESIDENTIAL);
        customer.setFullName("Mario Rossi");
        customer.setPhone("+39021234567");
        try {
            var id = Customer.class.getDeclaredField("id");
            id.setAccessible(true);
            id.set(customer, 10L);
        } catch (ReflectiveOperationException ex) {
            throw new IllegalStateException(ex);
        }
        return customer;
    }
}
