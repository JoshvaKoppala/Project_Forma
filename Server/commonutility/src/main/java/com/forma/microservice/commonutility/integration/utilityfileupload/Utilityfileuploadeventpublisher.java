package com.forma.microservice.commonutility.integration.utilityfileupload;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;

import com.forma.microservice.commonutility.utilitymodels.FileUploadEvent;

@Service
public class Utilityfileuploadeventpublisher {

    private static final Logger log = LoggerFactory.getLogger(Utilityfileuploadeventpublisher.class);

    private final KafkaTemplate<String, FileUploadEvent> kafkaTemplate;
    private static final String TOPIC = "forma-topic";

    public Utilityfileuploadeventpublisher(KafkaTemplate<String, FileUploadEvent> kafkaTemplate) {
        this.kafkaTemplate = kafkaTemplate;
    }

    public void publishFileUploadEvent(String fileId, String fileName, String userId) {
        FileUploadEvent uploadEvent = new FileUploadEvent(fileId, fileName, userId);

        kafkaTemplate.send(TOPIC, uploadEvent).whenComplete((result, exception) -> {
            if (exception != null) {
                log.error("Failed to publish file-upload event; topic={}", TOPIC, exception);
            } else {
                log.info("Published file-upload event; topic={}", TOPIC);
            }
        });
    }
}
