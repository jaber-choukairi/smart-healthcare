package tn.enicarthage.soc.orchestrator.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.oxm.jaxb.Jaxb2Marshaller;
import org.springframework.web.client.RestClient;
import org.springframework.ws.client.core.WebServiceTemplate;

@Configuration
@EnableConfigurationProperties(AnnuaireProperties.class)
public class ClientsConfig {

    @Bean
    public Jaxb2Marshaller soapMarshaller() {
        Jaxb2Marshaller marshaller = new Jaxb2Marshaller();
        marshaller.setContextPath("tn.enicarthage.soc.orchestrator.soapclient");
        return marshaller;
    }

    @Bean
    public WebServiceTemplate webServiceTemplate(Jaxb2Marshaller soapMarshaller,
                                                 @Value("${orchestrator.soap-uri:http://localhost:8081/ws}") String soapUri) {
        WebServiceTemplate template = new WebServiceTemplate();
        template.setMarshaller(soapMarshaller);
        template.setUnmarshaller(soapMarshaller);
        template.setDefaultUri(soapUri);
        return template;
    }

    @Bean
    public RestClient restPortailRestClient(RestClient.Builder builder,
                                            @Value("${orchestrator.rest-base-url:http://localhost:8082}") String baseUrl) {
        return builder.baseUrl(baseUrl).build();
    }
}