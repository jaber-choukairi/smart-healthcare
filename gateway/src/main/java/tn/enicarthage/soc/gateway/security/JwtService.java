package tn.enicarthage.soc.gateway.security;

import java.nio.charset.StandardCharsets;
import java.text.ParseException;
import java.util.Date;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.nimbusds.jose.JOSEException;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.MACSigner;
import com.nimbusds.jose.crypto.MACVerifier;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;

@Service
public class JwtService {

    public record Identite(String username, String role, String patientId) {
    }

    private final byte[] cle;
    private final long dureeMs;

    public JwtService(@Value("${gateway.jwt.secret}") String secret,
                      @Value("${gateway.jwt.duree-minutes:60}") long dureeMinutes) {
        this.cle = secret.getBytes(StandardCharsets.UTF_8);
        if (cle.length < 32) {
            throw new IllegalStateException("gateway.jwt.secret doit faire au moins 32 caractères");
        }
        this.dureeMs = dureeMinutes * 60_000;
    }

    public long dureeSecondes() {
        return dureeMs / 1000;
    }

    public String generer(String username, String role, String patientId) {
        try {
            JWTClaimsSet.Builder claims = new JWTClaimsSet.Builder()
                    .subject(username)
                    .issuer("smart-healthcare-gateway")
                    .claim("role", role)
                    .issueTime(new Date())
                    .expirationTime(new Date(System.currentTimeMillis() + dureeMs));
            if (patientId != null) {
                claims.claim("patientId", patientId);
            }
            SignedJWT jwt = new SignedJWT(new JWSHeader(JWSAlgorithm.HS256), claims.build());
            jwt.sign(new MACSigner(cle));
            return jwt.serialize();
        } catch (JOSEException e) {
            throw new IllegalStateException("Impossible de signer le jeton", e);
        }
    }

    // Renvoie l'identité si la signature est valide et le jeton non expiré, sinon vide
    public Optional<Identite> verifier(String jeton) {
        try {
            SignedJWT jwt = SignedJWT.parse(jeton);
            if (!jwt.verify(new MACVerifier(cle))) {
                return Optional.empty();
            }
            JWTClaimsSet claims = jwt.getJWTClaimsSet();
            Date expiration = claims.getExpirationTime();
            if (expiration == null || expiration.before(new Date())) {
                return Optional.empty();
            }
            return Optional.of(new Identite(claims.getSubject(),
                    claims.getStringClaim("role"), claims.getStringClaim("patientId")));
        } catch (ParseException | JOSEException | RuntimeException e) {
            return Optional.empty();
        }
    }
}