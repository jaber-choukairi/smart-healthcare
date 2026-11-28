package tn.enicarthage.soc.soap.config;

import org.springframework.boot.web.servlet.ServletRegistrationBean;
import org.springframework.context.ApplicationContext;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.ClassPathResource;
import org.springframework.ws.config.annotation.EnableWs;
import org.springframework.ws.transport.http.MessageDispatcherServlet;
import org.springframework.ws.wsdl.wsdl11.DefaultWsdl11Definition;
import org.springframework.xml.xsd.SimpleXsdSchema;
import org.springframework.xml.xsd.XsdSchema;

@EnableWs
@Configuration
public class WebServiceConfig {

    public static final String NAMESPACE = "http://enicarthage.tn/soc/dossier-patient";

    // Toutes les requêtes SOAP arrivent sur /ws/*
    @Bean
    public ServletRegistrationBean<MessageDispatcherServlet> messageDispatcherServlet(ApplicationContext context) {
        MessageDispatcherServlet servlet = new MessageDispatcherServlet();
        servlet.setApplicationContext(context);
        servlet.setTransformWsdlLocations(true);
        return new ServletRegistrationBean<>(servlet, "/ws/*");
    }

    // Le nom du bean ("dossierPatient") donne l'URL du WSDL : /ws/dossierPatient.wsdl
    @Bean(name = "dossierPatient")
    public DefaultWsdl11Definition dossierPatientWsdl(XsdSchema dossierPatientSchema) {
        DefaultWsdl11Definition wsdl = new DefaultWsdl11Definition();
        wsdl.setPortTypeName("DossierPatientPort");
        wsdl.setLocationUri("/ws");
        wsdl.setTargetNamespace(NAMESPACE);
        wsdl.setSchema(dossierPatientSchema);
        return wsdl;
    }

    @Bean
    public XsdSchema dossierPatientSchema() {
        return new SimpleXsdSchema(new ClassPathResource("xsd/dossier-patient.xsd"));
    }
}