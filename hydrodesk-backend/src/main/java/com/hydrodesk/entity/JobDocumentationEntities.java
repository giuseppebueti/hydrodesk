package com.hydrodesk.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.time.Instant;

public final class JobDocumentationEntities {
    private JobDocumentationEntities() {
    }

    @Entity
    @Table(name = "attachments")
    public static class Attachment extends AuditableEntity {

        @Id
        @GeneratedValue(strategy = GenerationType.IDENTITY)
        private Long id;

        @ManyToOne(fetch = FetchType.LAZY, optional = false)
        @JoinColumn(name = "job_id", nullable = false)
        private Job job;

        @ManyToOne(fetch = FetchType.LAZY)
        @JoinColumn(name = "installation_id")
        private Installation installation;

        @Column(nullable = false, length = 40)
        private String type;

        @Column(name = "file_name", nullable = false, length = 255)
        private String fileName;

        @Column(name = "content_type", nullable = false, length = 120)
        private String contentType;

        @Column(name = "size_bytes", nullable = false)
        private long sizeBytes;

        @Column(name = "storage_key", nullable = false, length = 500)
        private String storageKey;

        @Column(name = "uploaded_by", nullable = false)
        private Long uploadedBy;

        @Column(name = "uploaded_at", nullable = false)
        private Instant uploadedAt;

        public Long getId() {
            return id;
        }

        public Job getJob() {
            return job;
        }

        public void setJob(Job job) {
            this.job = job;
        }

        public Installation getInstallation() {
            return installation;
        }

        public void setInstallation(Installation installation) {
            this.installation = installation;
        }

        public String getType() {
            return type;
        }

        public void setType(String type) {
            this.type = type;
        }

        public String getFileName() {
            return fileName;
        }

        public void setFileName(String fileName) {
            this.fileName = fileName;
        }

        public String getContentType() {
            return contentType;
        }

        public void setContentType(String contentType) {
            this.contentType = contentType;
        }

        public long getSizeBytes() {
            return sizeBytes;
        }

        public void setSizeBytes(long sizeBytes) {
            this.sizeBytes = sizeBytes;
        }

        public String getStorageKey() {
            return storageKey;
        }

        public void setStorageKey(String storageKey) {
            this.storageKey = storageKey;
        }

        public Long getUploadedBy() {
            return uploadedBy;
        }

        public void setUploadedBy(Long uploadedBy) {
            this.uploadedBy = uploadedBy;
        }

        public Instant getUploadedAt() {
            return uploadedAt;
        }

        public void setUploadedAt(Instant uploadedAt) {
            this.uploadedAt = uploadedAt;
        }
    }

    @Entity
    @Table(name = "signatures")
    public static class Signature extends AuditableEntity {

        @Id
        @GeneratedValue(strategy = GenerationType.IDENTITY)
        private Long id;

        @ManyToOne(fetch = FetchType.LAZY, optional = false)
        @JoinColumn(name = "job_id", nullable = false)
        private Job job;

        @Column(name = "signer_name", nullable = false, length = 160)
        private String signerName;

        @Column(name = "captured_at", nullable = false)
        private Instant capturedAt;

        @Column(name = "storage_key", nullable = false, length = 500)
        private String storageKey;

        public Long getId() {
            return id;
        }

        public Job getJob() {
            return job;
        }

        public void setJob(Job job) {
            this.job = job;
        }

        public String getSignerName() {
            return signerName;
        }

        public void setSignerName(String signerName) {
            this.signerName = signerName;
        }

        public Instant getCapturedAt() {
            return capturedAt;
        }

        public void setCapturedAt(Instant capturedAt) {
            this.capturedAt = capturedAt;
        }

        public String getStorageKey() {
            return storageKey;
        }

        public void setStorageKey(String storageKey) {
            this.storageKey = storageKey;
        }
    }
}
