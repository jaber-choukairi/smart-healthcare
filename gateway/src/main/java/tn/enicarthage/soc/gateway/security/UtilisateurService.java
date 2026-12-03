package tn.enicarthage.soc.gateway.security;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class UtilisateurService {

    public record Utilisateur(String username, String motDePasseHache, String role, String patientId) {
    }

    private final BCryptPasswordEncoder encodeur = new BCryptPasswordEncoder();
    private final Map<String, Utilisateur> utilisateurs = new HashMap<>();

    public UtilisateurService() {
        // Comptes fictifs de démonstration ; seuls les hachés BCrypt sont gardés en mémoire
        ajouter("amine", "patient123", "PATIENT", "P001");
        ajouter("sarra", "patient123", "PATIENT", "P002");
        ajouter("dr.mansour", "medecin123", "MEDECIN", null);
        ajouter("admin", "admin123", "ADMIN", null);
    }

    private void ajouter(String username, String motDePasse, String role, String patientId) {
        utilisateurs.put(username, new Utilisateur(username, encodeur.encode(motDePasse), role, patientId));
    }

    public Optional<Utilisateur> authentifier(String username, String motDePasse) {
        Utilisateur utilisateur = utilisateurs.get(username);
        if (utilisateur == null || motDePasse == null
                || !encodeur.matches(motDePasse, utilisateur.motDePasseHache())) {
            return Optional.empty();
        }
        return Optional.of(utilisateur);
    }
}