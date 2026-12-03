package tn.enicarthage.soc.gateway.security;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.core.io.buffer.DataBuffer;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.stereotype.Component;
import org.springframework.util.AntPathMatcher;
import org.springframework.web.server.ServerWebExchange;

import reactor.core.publisher.Mono;
import tn.enicarthage.soc.gateway.security.JwtService.Identite;

@Component
public class JwtAuthFilter implements GlobalFilter, Ordered {

    private static final AntPathMatcher MATCHER = new AntPathMatcher();
    private static final String CHEMIN_FLUX = "/api/interventions/stream";

    private static final Set<String> TOUS = Set.of("PATIENT", "MEDECIN", "ADMIN");
    private static final Set<String> PERSONNEL = Set.of("MEDECIN", "ADMIN");
    private static final Set<String> ADMIN = Set.of("ADMIN");

    // roles == null : accès public. La première règle qui correspond est appliquée.
    private record Regle(String motif, Set<String> roles) {
    }

    private static final List<Regle> REGLES = List.of(
            new Regle("/graphiql/**", null),
            new Regle("/api/patients/**", TOUS),
            new Regle("/api/rendez-vous/**", TOUS),
            new Regle("/api/creneaux/**", TOUS),
            new Regle("/api/medecins/**", TOUS),
            new Regle("/api/urgences/**", PERSONNEL),
            new Regle("/api/interventions/**", PERSONNEL),
            new Regle("/api/workflow/**", ADMIN),
            new Regle("/graphql/**", PERSONNEL),
            new Regle("/ws/**", ADMIN));

    private final JwtService jwt;

    public JwtAuthFilter(JwtService jwt) {
        this.jwt = jwt;
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        ServerHttpRequest requete = exchange.getRequest();
        String chemin = requete.getPath().value();

        // Les requêtes préliminaires CORS n'ont pas de jeton
        if (HttpMethod.OPTIONS.equals(requete.getMethod())) {
            return chain.filter(exchange);
        }

        Regle regle = REGLES.stream().filter(r -> MATCHER.match(r.motif(), chemin)).findFirst().orElse(null);
        if (regle == null) {
            return refuser(exchange, HttpStatus.FORBIDDEN, "Accès non autorisé");
        }
        if (regle.roles() == null) {
            return chain.filter(exchange);
        }

        String jeton = extraireJeton(exchange, chemin);
        if (jeton == null) {
            return refuser(exchange, HttpStatus.UNAUTHORIZED,
                    "Authentification requise : en-tête Authorization: Bearer <jeton>");
        }
        Optional<Identite> identite = jwt.verifier(jeton);
        if (identite.isEmpty()) {
            return refuser(exchange, HttpStatus.UNAUTHORIZED, "Jeton invalide ou expiré");
        }

        Identite id = identite.get();
        if (!regle.roles().contains(id.role())) {
            return refuser(exchange, HttpStatus.FORBIDDEN,
                    "Le rôle " + id.role() + " n'a pas accès à cette ressource");
        }
        if ("PATIENT".equals(id.role()) && !accesPatientAutorise(chemin, id)) {
            return refuser(exchange, HttpStatus.FORBIDDEN, "Un patient ne peut consulter que son propre dossier");
        }

        // Transmission de l'identité aux services, après avoir écarté celle que le client aurait forgée
        ServerHttpRequest transmise = requete.mutate().headers(h -> {
            h.remove("X-User");
            h.remove("X-Role");
            h.add("X-User", id.username());
            h.add("X-Role", id.role());
        }).build();
        return chain.filter(exchange.mutate().request(transmise).build());
    }

    private String extraireJeton(ServerWebExchange exchange, String chemin) {
        String entete = exchange.getRequest().getHeaders().getFirst(HttpHeaders.AUTHORIZATION);
        if (entete != null && entete.startsWith("Bearer ")) {
            return entete.substring(7).trim();
        }
        // EventSource (SSE) ne peut pas envoyer d'en-tête : jeton accepté en paramètre, pour ce chemin seulement
        if (CHEMIN_FLUX.equals(chemin)) {
            return exchange.getRequest().getQueryParams().getFirst("access_token");
        }
        return null;
    }

    // /api/patients/{id}/... : l'identifiant doit être celui du patient connecté
    private boolean accesPatientAutorise(String chemin, Identite id) {
        if (!chemin.startsWith("/api/patients/")) {
            return true;
        }
        String[] segments = chemin.split("/"); // "", "api", "patients", "P001", ...
        return segments.length > 3 && segments[3].equalsIgnoreCase(String.valueOf(id.patientId()));
    }

    private Mono<Void> refuser(ServerWebExchange exchange, HttpStatus statut, String message) {
        exchange.getResponse().setStatusCode(statut);
        exchange.getResponse().getHeaders().setContentType(MediaType.APPLICATION_JSON);
        byte[] corps = ("{\"status\":" + statut.value() + ",\"erreur\":\"" + message + "\"}")
                .getBytes(StandardCharsets.UTF_8);
        DataBuffer tampon = exchange.getResponse().bufferFactory().wrap(corps);
        return exchange.getResponse().writeWith(Mono.just(tampon));
    }

    @Override
    public int getOrder() {
        return -1;
    }
}