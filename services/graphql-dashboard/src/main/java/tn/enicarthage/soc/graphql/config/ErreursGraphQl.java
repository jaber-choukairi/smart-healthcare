package tn.enicarthage.soc.graphql.config;

import org.springframework.graphql.execution.DataFetcherExceptionResolverAdapter;
import org.springframework.graphql.execution.ErrorType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClientException;
import org.springframework.ws.client.WebServiceIOException;

import graphql.GraphQLError;
import graphql.GraphqlErrorBuilder;
import graphql.schema.DataFetchingEnvironment;

@Component
public class ErreursGraphQl extends DataFetcherExceptionResolverAdapter {

    @Override
    protected GraphQLError resolveToSingleError(Throwable ex, DataFetchingEnvironment env) {
        if (ex instanceof RestClientException || ex instanceof WebServiceIOException) {
            return GraphqlErrorBuilder.newError(env)
                    .errorType(ErrorType.INTERNAL_ERROR)
                    .message("Service indisponible pour le champ '" + env.getField().getName()
                            + "' : " + ex.getMessage())
                    .build();
        }
        return null; // les autres erreurs suivent le traitement par défaut
    }
}