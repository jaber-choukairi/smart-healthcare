package tn.enicarthage.soc.orchestrator.config;

import java.util.Map;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "orchestrator")
public record AnnuaireProperties(Map<String, String> cnam) {
}