package com.forma.microservice.commonutility.integration.utilityfileupload;

import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import com.forma.microservice.commonutility.utilitymodels.FormaFile;
import com.forma.microservice.commonutility.utilityrepositories.UtilityfileRepository;

@Service
public class UtilityfileuploadService {

    private static final Logger log = LoggerFactory.getLogger(UtilityfileuploadService.class);

    private final UtilityfileRepository utilityfileRepository;
    private final Utilityfileuploadeventpublisher utilityfileuploadeventpublisher;

    public UtilityfileuploadService(UtilityfileRepository utilityfileRepository,
            Utilityfileuploadeventpublisher utilityfileuploadeventpublisher) {
        this.utilityfileRepository = utilityfileRepository;
        this.utilityfileuploadeventpublisher = utilityfileuploadeventpublisher;
    }

    public Map<String, String> fileUpload(MultipartFile file, String userId) {

        try {
            FormaFile formaFile = new FormaFile();
            formaFile.setUserId(userId);
            formaFile.setFileName(file.getOriginalFilename());
            formaFile.setFileType(file.getContentType());
            formaFile.setFileData(file.getBytes());
            FormaFile savedFile = utilityfileRepository.save(formaFile);
            utilityfileuploadeventpublisher.publishFileUploadEvent(savedFile.getFileId(), savedFile.getFileName(), savedFile.getUserId());
            log.info("File uploaded and saved; sizeBytes={}", file.getSize());
            return Map.of(
                    "fileId", savedFile.getFileId(),
                    "fileName", savedFile.getFileName());

        } catch (Exception e) {
            log.error("File upload failed", e);
            return Map.of("error", "File upload failed!");
        }
    }

}
