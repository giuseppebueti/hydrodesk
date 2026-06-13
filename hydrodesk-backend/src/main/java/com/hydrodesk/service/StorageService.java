package com.hydrodesk.service;

import java.io.InputStream;

public interface StorageService {
    String store(String fileName, String contentType, InputStream content);
}
