package com.forma.microservice.commonutility.integration.utilityfileupload;

import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import java.util.Map;

import com.forma.microservice.commonutility.utilitymodels.FormaFile;
import com.forma.microservice.commonutility.utilityrepositories.UtilityfileRepository;

@Service
public class UtilityfileuploadService {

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
            return Map.of(
                    "fileId", savedFile.getFileId(),
                    "fileName", savedFile.getFileName());

        } catch (Exception e) {
            return Map.of("error", "File upload failed!");
        }
    }

}
