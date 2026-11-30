package com.forma.microservice.commonaiagent.integration.aiagentfileingestion;

import java.util.List;
import java.util.Map;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.document.Document;
import org.springframework.ai.reader.tika.TikaDocumentReader;
import org.springframework.ai.transformer.splitter.TokenTextSplitter;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.ai.vectorstore.filter.FilterExpressionBuilder;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.io.Resource;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class AiAgentRagFileIngestionService implements ApplicationRunner {

    private static final Logger log =
            LoggerFactory.getLogger(AiAgentRagFileIngestionService.class);

    private final VectorStore vectorStore;
    private final Resource defaultPdf;

    public AiAgentRagFileIngestionService(
            VectorStore vectorStore,
            @Value("classpath:LowBackPain.pdf") Resource defaultPdf) {
        this.vectorStore = vectorStore;
        this.defaultPdf = defaultPdf;
    }

    @Override
    public void run(ApplicationArguments args) {
        ingestDefaultPdf();
    }

    public void ingestDefaultPdf() {
        String fileName = "LowBackPain.pdf";

        try {
            if (!defaultPdf.exists()) {
                log.warn("Default RAG PDF not found: {}", fileName);
                return;
            }

            TikaDocumentReader tikaReader = new TikaDocumentReader(defaultPdf);
            List<Document> rawDocuments = tikaReader.get();

            TokenTextSplitter textSplitter = TokenTextSplitter.builder().build();
            List<Document> chunkedDocuments = textSplitter.apply(rawDocuments);

            AtomicInteger chunkIndex = new AtomicInteger();
            List<Document> documents = chunkedDocuments.stream()
                    .map(chunk -> new Document(
                            UUID.nameUUIDFromBytes(
                                    ("default-rag-" + fileName + "-" + chunkIndex.getAndIncrement())
                                            .getBytes(StandardCharsets.UTF_8))
                                    .toString(),
                            chunk.getText(),
                            Map.of(
                                    "fileId", "default-rag",
                                    "fileName", fileName,
                                    "source", "default-rag")))
                    .toList();

            FilterExpressionBuilder filterBuilder = new FilterExpressionBuilder();
            vectorStore.delete(filterBuilder.eq("source", "default-rag").build());
            vectorStore.add(documents);
            log.info(
                    "Ingested default RAG PDF: file={}, chunks={}",
                    fileName,
                    documents.size());

        } catch (Exception exception) {
            log.error(
                    "Failed to ingest default RAG PDF: file={}",
                    fileName,
                    exception);
        }
    }
}
