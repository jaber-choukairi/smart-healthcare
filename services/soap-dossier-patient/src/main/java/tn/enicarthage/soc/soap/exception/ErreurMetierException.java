package tn.enicarthage.soc.soap.exception;

import org.springframework.ws.soap.server.endpoint.annotation.FaultCode;
import org.springframework.ws.soap.server.endpoint.annotation.SoapFault;

// Quand cette exception sort d'un endpoint, Spring-WS renvoie un SOAP Fault
// avec le message de l'exception comme texte d'erreur.
@SoapFault(faultCode = FaultCode.CLIENT)
public class ErreurMetierException extends RuntimeException {

    public ErreurMetierException(String message) {
        super(message);
    }
}