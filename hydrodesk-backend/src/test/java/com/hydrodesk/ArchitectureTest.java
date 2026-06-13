package com.hydrodesk;

import org.junit.jupiter.api.Test;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.RestController;

import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.util.Arrays;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class ArchitectureTest {

    private static final List<Class<?>> CONTROLLERS = List.of(
            com.hydrodesk.controller.AuthController.class,
            com.hydrodesk.controller.CustomerController.class,
            com.hydrodesk.controller.DispatchController.class,
            com.hydrodesk.controller.InstallationController.class,
            com.hydrodesk.controller.InventoryController.class,
            com.hydrodesk.controller.JobController.class,
            com.hydrodesk.controller.NotificationController.class,
            com.hydrodesk.controller.ReportController.class,
            com.hydrodesk.controller.ServiceRequestController.class,
            com.hydrodesk.controller.TechnicianJobController.class,
            com.hydrodesk.controller.UserController.class
    );

    @Test
    void controllersRemainThinAndDoNotUseRepositoriesDirectly() {
        for (Class<?> controller : CONTROLLERS) {
            assertThat(controller.isAnnotationPresent(RestController.class) || controller.isAnnotationPresent(Controller.class))
                    .as(controller.getSimpleName() + " is a Spring controller")
                    .isTrue();
            assertThat(Arrays.stream(controller.getDeclaredFields()).map(Field::getType).map(Class::getPackageName))
                    .as(controller.getSimpleName() + " must depend on services, not repositories")
                    .noneMatch(packageName -> packageName.startsWith("com.hydrodesk.repository"));
            assertThat(Arrays.stream(controller.getDeclaredMethods())
                    .filter(method -> !method.isSynthetic())
                    .map(Method::getName))
                    .as(controller.getSimpleName() + " must not embed domain validation helpers")
                    .noneMatch(name -> name.startsWith("validate") || name.startsWith("ensure") || name.startsWith("apply"));
        }
    }
}
