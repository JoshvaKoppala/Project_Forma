package com.forma.microservice.commonaiagent.integration.aiagentaddcontext;

import java.util.List;
import java.util.stream.Collectors;

import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.SearchRequest;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.ai.vectorstore.filter.FilterExpressionBuilder;
import org.springframework.stereotype.Service;

import com.forma.microservice.commonaiagent.integration.aiagentfileingestion.AiAgentFileIngestionService;

@Service
public class AiAgentAddContextService {

    private final ChatClient chatClient;
    private final VectorStore vectorStore;
    private final AiAgentFileIngestionService ingestionService;

    public AiAgentAddContextService(
            ChatClient.Builder chatClientBuilder,
            VectorStore vectorStore,
            AiAgentFileIngestionService ingestionService) {
        this.chatClient = chatClientBuilder.build();
        this.vectorStore = vectorStore;
        this.ingestionService = ingestionService;
    }

    public String askWithContext(
            String userQuery,
            String fileId,
            String userId) {

        if (fileId != null && !fileId.isBlank()) {
                ingestionService.ensureIngested(fileId, userId);
        }

        // Perform similarity search in pgvector
        FilterExpressionBuilder filterBuilder = new FilterExpressionBuilder();
        org.springframework.ai.vectorstore.filter.FilterExpressionBuilder.Op filter;
        if (fileId != null && !fileId.isBlank()) {
            filter = userId == null || userId.isBlank()
                    ? filterBuilder.eq("fileId", fileId)
                    : filterBuilder.and(
                            filterBuilder.eq("fileId", fileId),
                            filterBuilder.eq("userId", userId));
        } else {
            filter = filterBuilder.eq("source", "default-rag");
        }
        SearchRequest searchRequest = SearchRequest.builder()
                .query(userQuery)
                .topK(3)
                .filterExpression(filter.build())
                .build();
                System.out.println("SerchRequest-----------> "+searchRequest);

        List<Document> similarDocuments = vectorStore.similaritySearch(searchRequest);

        System.out.println(similarDocuments);

        // Extract and combine the context text from the documents
        String context = similarDocuments.stream()
                .map(Document::getText)
                .collect(Collectors.joining("\n\n"));

                System.out.println("Context---------------> "+context);

        // construct a strict system prompt to prevent hallucination
        String systemPrompt = """
                You are a helpful AI assistant. Use the following context to answer the user's question.
                If you do not know the answer based on the context, state that you do not know.
                Do not make up facts outside the provided context. If the question is out of the context reply with
                "Sorry, please ask questions related to the context. Thank you!!!!!"

                Context:
                {context}
                """;

        // send the augmented prompt to your local llm model
        return chatClient.prompt()
                .system(sp -> sp.text(systemPrompt).param("context", context))
                .user(userQuery)
                .call()
                .content();
    }

    public String askDirectly(String userQuery) {
        return chatClient.prompt()
                .user(userQuery)
                .call()
                .content();
    }
}
