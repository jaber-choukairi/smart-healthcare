package tn.enicarthage.soc.orchestrator.workflow;

import java.util.List;
import java.util.Optional;
import java.util.concurrent.ConcurrentLinkedDeque;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.Deque;

import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import tn.enicarthage.soc.orchestrator.model.FicheIntervention;

@Component
public class InterventionRegistry {

    private static final int TAILLE_MAX = 200;

    private final Deque<FicheIntervention> fiches = new ConcurrentLinkedDeque<>();
    private final List<SseEmitter> abonnes = new CopyOnWriteArrayList<>();

    public void ajouter(FicheIntervention fiche) {
        fiches.addFirst(fiche);
        while (fiches.size() > TAILLE_MAX) {
            fiches.pollLast();
        }
        diffuser(fiche);
    }

    public List<FicheIntervention> lister() {
        return List.copyOf(fiches);
    }

    public Optional<FicheIntervention> trouver(String id) {
        return fiches.stream().filter(f -> f.id().equals(id)).findFirst();
    }

    // Abonnement au flux en direct (Server-Sent Events)
    public SseEmitter abonner() {
        SseEmitter emetteur = new SseEmitter(0L); // 0 = pas de délai d'expiration
        abonnes.add(emetteur);
        emetteur.onCompletion(() -> abonnes.remove(emetteur));
        emetteur.onTimeout(() -> abonnes.remove(emetteur));
        emetteur.onError(e -> abonnes.remove(emetteur));
        try {
            emetteur.send(SseEmitter.event().comment("connecté"));
        } catch (Exception e) {
            abonnes.remove(emetteur);
        }
        return emetteur;
    }

    private void diffuser(FicheIntervention fiche) {
        for (SseEmitter emetteur : abonnes) {
            try {
                emetteur.send(SseEmitter.event()
                        .name("intervention")
                        .data(fiche, MediaType.APPLICATION_JSON));
            } catch (Exception e) {
                abonnes.remove(emetteur);
            }
        }
    }
}