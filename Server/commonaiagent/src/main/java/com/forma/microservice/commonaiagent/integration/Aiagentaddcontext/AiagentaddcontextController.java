package com.forma.microservice.commonaiagent.integration.aiagentaddcontext;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;

@RestController
public class AiAgentAddContextController {

    private final AiAgentAddContextService commonaiagentService;

    public AiAgentAddContextController(AiAgentAddContextService commonaiagentService) {
        this.commonaiagentService = commonaiagentService;
    }

    @PostMapping("/add/context")
    public String askAI(@RequestBody QueryDto query) {
        return commonaiagentService.askWithContext(query.getQuery(), null, null);
    }

    @PostMapping("/add/user/context")
    public String askUserContext(
            @RequestBody QueryDto query,
            @AuthenticationPrincipal Jwt jwt) {
        String userId = jwt != null ? jwt.getSubject() : null;
        return commonaiagentService.askWithContext(
                query.getQuery(),
                query.getFileId(),
                userId);
    }

    @PostMapping("/ask")
    public String askDirectly(@RequestBody QueryDto query) {
        return commonaiagentService.askDirectly(query.getQuery());
    }

}
