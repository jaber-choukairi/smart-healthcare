package tn.enicarthage.soc.rest.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI portailPatientOpenAPI() {
        return new OpenAPI().info(new Info()
                .title("Portail Patient et Prise de Rendez-vous")
                .version("1.0.0")
                .description("Service REST de la plateforme Smart Healthcare : créneaux, rendez-vous, "
                        + "urgences, profil patient et ordonnances."));
    }
}