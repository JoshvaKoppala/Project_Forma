package com.forma.microservice.commonaiagent.integration.aiagentfileingestion;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.ai.document.Document;
import org.springframework.ai.reader.tika.TikaDocumentReader;
import org.springframework.ai.transformer.splitter.TokenTextSplitter;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.stereotype.Service;

import com.forma.microservice.commonaiagent.aiagentfeignclient.CommonUtilityFeignClient;

@Service
public class AiAgentFileIngestionService {

    private final VectorStore vectorStore;
    private final CommonUtilityFeignClient commonUtilityFeignClient;

    public AiAgentFileIngestionService(VectorStore vectorStore, CommonUtilityFeignClient commonUtilityFeignClient) {
        this.vectorStore = vectorStore;
        this.commonUtilityFeignClient = commonUtilityFeignClient;
    }

    public void processAndStoreFile(String fileId, String fileName, String userId) {
        byte[] fileBytes = commonUtilityFeignClient.fetchFile(fileId);
        ByteArrayResource resource = new ByteArrayResource(fileBytes);

        TikaDocumentReader tikaReader = new TikaDocumentReader(resource);
        List<Document> rawDocuments = tikaReader.get();

        TokenTextSplitter textSplitter = TokenTextSplitter.builder().build();
        List<Document> chunkedDocs = textSplitter.apply(rawDocuments);

        List<Document> finalDocs = new ArrayList<>();
        for (int i = 0; i < chunkedDocs.size(); i++) {
            Document doc = chunkedDocs.get(i);
            String documentId = UUID.nameUUIDFromBytes(
                    (fileId + "-" + i).getBytes(StandardCharsets.UTF_8)).toString();
            Map<String, Object> metadata = userId == null || userId.isBlank()
                    ? Map.of("fileId", fileId, "fileName", fileName, "source", "uploaded")
                    : Map.of("fileId", fileId, "fileName", fileName, "userId", userId, "source", "uploaded");

            finalDocs.add(new Document(documentId, doc.getText(), metadata));
        }

        vectorStore.add(finalDocs);
    }

    public void ensureIngested(String fileId, String userId) {
        processAndStoreFile(fileId, "uploaded-document", userId);
    }
}
