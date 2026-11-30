package com.forma.microservice.commonaiagent.integration.aiagentaddcontext;

public class QueryDto {

    private String query;
    private String fileId;

    public QueryDto() {
    }

    public String getQuery() {
        return query;
    }

    public String getFileId() {
        return fileId;
    }

    @Override
    public String toString() {
        return "QueryDto [query=" + query + "]";
    }

    public void setQuery(String query) {
        this.query = query;
    }

    public void setFileId(String fileId) {
        this.fileId = fileId;
    }

    public QueryDto(String query) {
        this.query = query;
    }

}
