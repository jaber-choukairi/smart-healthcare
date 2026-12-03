package tn.enicarthage.soc.gateway.security;

import java.util.Map;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import tn.enicarthage.soc.gateway.security.UtilisateurService.Utilisateur;

@RestController
@RequestMapping("/auth")
public class AuthController {

    public record LoginRequest(String username, String password) {
    }

    public record LoginResponse(String token, String type, long expireDansSecondes,
                                String username, String role, String patientId) {
    }

    private final UtilisateurService utilisateurs;
    private final JwtService jwt;

    public AuthController(UtilisateurService utilisateurs, JwtService jwt) {
        this.utilisateurs = utilisateurs;
        this.jwt = jwt;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest requete) {
        if (requete.username() == null || requete.password() == null) {
            return ResponseEntity.badRequest()
                    .body(Map.of("status", 400, "erreur", "username et password sont obligatoires"));
        }

        Optional<Utilisateur> trouve = utilisateurs.authentifier(requete.username(), requete.password());
        if (trouve.isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("status", 401, "erreur", "Identifiants invalides"));
        }

        Utilisateur u = trouve.get();
        String token = jwt.generer(u.username(), u.role(), u.patientId());
        return ResponseEntity.ok(new LoginResponse(token, "Bearer", jwt.dureeSecondes(),
                u.username(), u.role(), u.patientId()));
    }
}