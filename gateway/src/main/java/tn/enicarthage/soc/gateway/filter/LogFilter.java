package tn.enicarthage.soc.gateway.filter;

import java.util.Optional;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;

import reactor.core.publisher.Mono;

@Component
public class LogFilter implements GlobalFilter, Ordered {

    private static final Logger log = LoggerFactory.getLogger(LogFilter.class);

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        long debut = System.nanoTime();

        String idRequete = Optional.ofNullable(exchange.getRequest().getHeaders().getFirst("X-Request-Id"))
                .orElseGet(() -> UUID.randomUUID().toString().substring(0, 8));

        ServerHttpRequest requete = exchange.getRequest().mutate()
                .header("X-Request-Id", idRequete)
                .build();
        exchange.getResponse().getHeaders().set("X-Request-Id", idRequete);

        String methode = requete.getMethod().name();
        String chemin = requete.getPath().value();

        return chain.filter(exchange.mutate().request(requete).build())
                .doFinally(signal -> {
                    long ms = (System.nanoTime() - debut) / 1_000_000;
                    log.info("[{}] {} {} -> {} ({} ms)", idRequete, methode, chemin,
                            exchange.getResponse().getStatusCode(), ms);
                });
    }

    @Override
    public int getOrder() {
        return Ordered.HIGHEST_PRECEDENCE;
    }
}