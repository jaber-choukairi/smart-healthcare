package tn.enicarthage.soc.graphql.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.oxm.jaxb.Jaxb2Marshaller;
import org.springframework.ws.client.core.WebServiceTemplate;

@Configuration
public class ClientsConfig {

    @Bean
    public Jaxb2Marshaller soapMarshaller() {
        Jaxb2Marshaller marshaller = new Jaxb2Marshaller();
        marshaller.setContextPath("tn.enicarthage.soc.graphql.soapclient");
        return marshaller;
    }

    @Bean
    public WebServiceTemplate webServiceTemplate(Jaxb2Marshaller soapMarshaller,
                                                 @Value("${dashboard.soap-uri:http://localhost:8081/ws}") String soapUri) {
        WebServiceTemplate template = new WebServiceTemplate();
        template.setMarshaller(soapMarshaller);
        template.setUnmarshaller(soapMarshaller);
        template.setDefaultUri(soapUri);
        return template;
    }
}