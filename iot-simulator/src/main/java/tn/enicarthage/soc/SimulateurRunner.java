package tn.enicarthage.soc.simulator;

import java.util.Random;
import java.util.concurrent.atomic.AtomicBoolean;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import io.grpc.ManagedChannel;
import io.grpc.ManagedChannelBuilder;
import io.grpc.stub.StreamObserver;
import tn.enicarthage.soc.telemetrie.proto.Constantes;
import tn.enicarthage.soc.telemetrie.proto.ResumeFlux;
import tn.enicarthage.soc.telemetrie.proto.TelemetrieServiceGrpc;

@Component
public class SimulateurRunner implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(SimulateurRunner.class);

    @Value("${simulator.target:localhost:9090}")
    private String target;

    @Value("${simulator.patient-id:P001}")
    private String patientId;

    @Value("${simulator.interval-ms:1000}")
    private long intervalMs;

    @Value("${simulator.anomaly-every:15}")
    private int anomalyEvery;

    private final Random random = new Random();

    @Override
    public void run(String... args) throws InterruptedException {
        while (true) {
            log.info("Connexion au serveur de télémétrie {} ...", target);
            ManagedChannel channel = ManagedChannelBuilder.forTarget(target).usePlaintext().build();
            AtomicBoolean erreur = new AtomicBoolean(false);

            StreamObserver<ResumeFlux> reponse = new StreamObserver<>() {
                @Override
                public void onNext(ResumeFlux resume) {
                    log.info("Résumé du serveur : {} mesures, {} alertes", resume.getNbMesures(), resume.getNbAlertes());
                }

                @Override
                public void onError(Throwable t) {
                    log.warn("Connexion perdue : {}", t.getMessage());
                    erreur.set(true);
                }

                @Override
                public void onCompleted() {
                }
            };

            StreamObserver<Constantes> flux = TelemetrieServiceGrpc.newStub(channel).envoyerConstantes(reponse);

            try {
                int numero = 0;
                while (!erreur.get()) {
                    numero++;
                    Constantes mesure = genererMesure(numero);
                    flux.onNext(mesure);
                    log.info("Mesure #{} envoyée : FC={} SpO2={} T={} TA={}/{}",
                            numero, mesure.getFrequenceCardiaque(), mesure.getSpo2(),
                            mesure.getTemperature(), mesure.getTensionSystolique(), mesure.getTensionDiastolique());
                    Thread.sleep(intervalMs);
                }
            } catch (RuntimeException e) {
                log.warn("Envoi impossible : {}", e.getMessage());
            } finally {
                channel.shutdownNow();
            }

            Thread.sleep(3000); // pause avant de retenter la connexion
        }
    }

    private Constantes genererMesure(int numero) {
        // valeurs normales
        int fc = 60 + random.nextInt(41);          // 60 - 100 bpm
        int spo2 = 95 + random.nextInt(6);         // 95 - 100 %
        double temperature = 36.5 + random.nextDouble(); // 36,5 - 37,5 °C
        int systolique = 110 + random.nextInt(21); // 110 - 130
        int diastolique = 70 + random.nextInt(16); // 70 - 85

        // une anomalie de temps en temps
        if (numero % anomalyEvery == 0) {
            switch (random.nextInt(4)) {
                case 0 -> fc = 150 + random.nextInt(31);               // tachycardie
                case 1 -> spo2 = 82 + random.nextInt(8);               // détresse respiratoire
                case 2 -> fc = 30 + random.nextInt(10);                // bradycardie
                default -> temperature = 39.6 + random.nextDouble();   // forte fièvre
            }
            log.warn(">>> Anomalie simulée sur la mesure #{}", numero);
        }

        return Constantes.newBuilder()
                .setPatientId(patientId)
                .setFrequenceCardiaque(fc)
                .setSpo2(spo2)
                .setTemperature(Math.round(temperature * 10) / 10.0)
                .setTensionSystolique(systolique)
                .setTensionDiastolique(diastolique)
                .setHorodatage(System.currentTimeMillis())
                .build();
    }
}