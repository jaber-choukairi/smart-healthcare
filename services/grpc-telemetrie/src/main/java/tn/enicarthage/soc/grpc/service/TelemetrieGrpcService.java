package tn.enicarthage.soc.grpc.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import io.grpc.stub.ServerCallStreamObserver;
import io.grpc.stub.StreamObserver;
import tn.enicarthage.soc.telemetrie.proto.AbonnementRequest;
import tn.enicarthage.soc.telemetrie.proto.Alerte;
import tn.enicarthage.soc.telemetrie.proto.Constantes;
import tn.enicarthage.soc.telemetrie.proto.ResumeFlux;
import tn.enicarthage.soc.telemetrie.proto.TelemetrieServiceGrpc;

@Component
public class TelemetrieGrpcService extends TelemetrieServiceGrpc.TelemetrieServiceImplBase {

    private static final Logger log = LoggerFactory.getLogger(TelemetrieGrpcService.class);

    private final DetecteurSeuils detecteur;
    private final AlerteBroadcaster broadcaster;

    public TelemetrieGrpcService(DetecteurSeuils detecteur, AlerteBroadcaster broadcaster) {
        this.detecteur = detecteur;
        this.broadcaster = broadcaster;
    }

    @Override
    public StreamObserver<Constantes> envoyerConstantes(StreamObserver<ResumeFlux> responseObserver) {
        return new StreamObserver<>() {
            private int nbMesures = 0;
            private int nbAlertes = 0;

            @Override
            public void onNext(Constantes c) {
                nbMesures++;
                log.debug("Mesure reçue : patient={} FC={} SpO2={} T={}",
                        c.getPatientId(), c.getFrequenceCardiaque(), c.getSpo2(), c.getTemperature());

                for (Alerte alerte : detecteur.analyser(c)) {
                    nbAlertes++;
                    log.warn("ALERTE [{}] {} patient={} valeur={}",
                            alerte.getGravite(), alerte.getType(), alerte.getPatientId(), alerte.getValeurMesuree());
                    broadcaster.publier(alerte);
                }
            }

            @Override
            public void onError(Throwable t) {
                log.warn("Flux du capteur interrompu : {}", t.getMessage());
            }

            @Override
            public void onCompleted() {
                responseObserver.onNext(ResumeFlux.newBuilder()
                        .setNbMesures(nbMesures)
                        .setNbAlertes(nbAlertes)
                        .build());
                responseObserver.onCompleted();
            }
        };
    }

    @Override
    public void souscrireAlertes(AbonnementRequest request, StreamObserver<Alerte> responseObserver) {
        broadcaster.abonner(request.getPatientId(), (ServerCallStreamObserver<Alerte>) responseObserver);
        // on ne termine pas le flux : il reste ouvert tant que l'abonné est connecté
    }
}