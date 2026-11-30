package com.forma.microservice.commonutility.integration.utilityfileupload;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import java.util.Map;

@RestController
@RequestMapping("/file")
public class UtilityfileuploadController {

    private final UtilityfileuploadService utilityfileuploadService;

    public UtilityfileuploadController(UtilityfileuploadService utilityfileuploadService) {
        this.utilityfileuploadService = utilityfileuploadService;
    }

    @PostMapping("/upload")
    public ResponseEntity<Object> fileUpload(@RequestParam("file") MultipartFile file, @AuthenticationPrincipal Jwt jwtToken) {
        String userId = jwtToken.getSubject();
        Map<String, String> result = utilityfileuploadService.fileUpload(file, userId);
        if (result.containsKey("error")) {
            return ResponseEntity.badRequest().body(result);
        }
        return ResponseEntity.ok(result);
    }

}