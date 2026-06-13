package com.hydrodesk;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableAsync;

@EnableAsync
@SpringBootApplication
public class HydrodeskBackendApplication {

    public static void main(String[] args) {
        SpringApplication.run(HydrodeskBackendApplication.class, args);
    }
}
