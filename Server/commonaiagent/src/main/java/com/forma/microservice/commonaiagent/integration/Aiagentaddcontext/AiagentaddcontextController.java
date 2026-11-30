package com.forma.microservice.commonaiagent.integration.aiagentaddcontext;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class AiAgentAddContextController {

    private final AiAgentAddContextService commonaiagentService;

    public AiAgentAddContextController(AiAgentAddContextService commonaiagentService) {
        this.commonaiagentService = commonaiagentService;
    }

    @PostMapping("/add/context")
    public String askAI(@RequestBody QueryDto query) {
        return commonaiagentService.askWithContext(query.getQuery());
    }

    @PostMapping("/add/user/context")
    public String askUserContext(@RequestBody QueryDto query) {
        return commonaiagentService.askWithContext(query.getQuery());
    }

    @PostMapping("/ask")
    public String askDirectly(@RequestBody QueryDto query) {
        return commonaiagentService.askDirectly(query.getQuery());
    }

}
