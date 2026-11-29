package com.urbanglide.driver.config;

import jakarta.servlet.*;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.io.IOException;

/**
 * Attaches the current instance port to every outgoing HTTP response header.
 * Allows client-side and gateway load balancer verification (e.g. X-Served-By: driver-service:8087 vs 8089).
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class InstanceHeaderFilter implements Filter {

    @Value("${server.port:8087}")
    private String serverPort;

    @Override
    public void doFilter(ServletRequest request, ServletResponse response, FilterChain chain)
            throws IOException, ServletException {
        if (response instanceof HttpServletResponse httpResponse) {
            httpResponse.setHeader("X-Served-By", "driver-service:" + serverPort);
            httpResponse.setHeader("X-Instance-Port", serverPort);
        }
        chain.doFilter(request, response);
    }
}
