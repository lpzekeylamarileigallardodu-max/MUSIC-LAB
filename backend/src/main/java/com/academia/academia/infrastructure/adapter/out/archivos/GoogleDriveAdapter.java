package com.academia.academia.infrastructure.adapter.out.archivos;

import com.academia.academia.domain.exception.ReglaDeNegocioException;
import com.academia.academia.domain.port.out.DriveArchivosPuerto;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

@Component
public class GoogleDriveAdapter implements DriveArchivosPuerto {

    private static final Logger log = LoggerFactory.getLogger(GoogleDriveAdapter.class);
    private static final String NOMBRE_CARPETA = "Academia Jaime Gallardo - archivos";

    private final String clientId;
    private final String clientSecret;
    private final String refreshToken;
    private String carpetaId;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
    private final ObjectMapper json = new ObjectMapper();

    private String accessToken;
    private Instant venceToken = Instant.EPOCH;

    public GoogleDriveAdapter(@Value("${academia.drive.client-id:}") String clientId,
                              @Value("${academia.drive.client-secret:}") String clientSecret,
                              @Value("${academia.drive.refresh-token:}") String refreshToken,
                              @Value("${academia.drive.carpeta-id:}") String carpetaId) {
        this.clientId = clientId;
        this.clientSecret = clientSecret;
        this.refreshToken = refreshToken;
        this.carpetaId = carpetaId;
    }

    @Override
    public boolean configurado() {
        return !clientId.isBlank() && !clientSecret.isBlank() && !refreshToken.isBlank();
    }

    @Override
    public synchronized String subir(byte[] contenido, String nombre, String tipoMime) {
        try {
            String token = token();
            String carpeta = carpeta(token);

            String limite = "limite_" + UUID.randomUUID();
            String metadatos = json.writeValueAsString(json.createObjectNode()
                    .put("name", nombre)
                    .set("parents", json.createArrayNode().add(carpeta)));
            ByteArrayOutputStream cuerpo = new ByteArrayOutputStream();
            cuerpo.write(("--" + limite + "\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n" + metadatos
                    + "\r\n--" + limite + "\r\nContent-Type: " + tipoMime + "\r\n\r\n").getBytes(StandardCharsets.UTF_8));
            cuerpo.write(contenido);
            cuerpo.write(("\r\n--" + limite + "--").getBytes(StandardCharsets.UTF_8));

            JsonNode archivo = enviar(HttpRequest.newBuilder(URI.create(
                            "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id"))
                    .header("Authorization", "Bearer " + token)
                    .header("Content-Type", "multipart/related; boundary=" + limite)
                    .POST(HttpRequest.BodyPublishers.ofByteArray(cuerpo.toByteArray())));
            String id = archivo.get("id").asString();

            enviar(HttpRequest.newBuilder(URI.create("https://www.googleapis.com/drive/v3/files/" + id + "/permissions"))
                    .header("Authorization", "Bearer " + token)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString("{\"role\":\"reader\",\"type\":\"anyone\"}")));

            log.info("Archivo subido a Google Drive: {} ({})", nombre, id);
            return "https://drive.google.com/file/d/" + id + "/view";
        } catch (IOException | InterruptedException e) {
            if (e instanceof InterruptedException) Thread.currentThread().interrupt();
            log.warn("No se pudo subir {} a Google Drive: {}", nombre, e.getMessage());
            throw new ReglaDeNegocioException("No se pudo subir el archivo a Google Drive. Intenta de nuevo.");
        }
    }

    private String token() throws IOException, InterruptedException {
        if (accessToken != null && Instant.now().isBefore(venceToken)) {
            return accessToken;
        }
        String form = "client_id=" + url(clientId) + "&client_secret=" + url(clientSecret)
                + "&refresh_token=" + url(refreshToken) + "&grant_type=refresh_token";
        JsonNode r = enviar(HttpRequest.newBuilder(URI.create("https://oauth2.googleapis.com/token"))
                .header("Content-Type", "application/x-www-form-urlencoded")
                .POST(HttpRequest.BodyPublishers.ofString(form)));
        accessToken = r.get("access_token").asString();
        venceToken = Instant.now().plusSeconds(r.path("expires_in").asLong(3600) - 60);
        return accessToken;
    }

    private String carpeta(String token) throws IOException, InterruptedException {
        if (carpetaId != null && !carpetaId.isBlank()) {
            return carpetaId;
        }
        String q = "name = '" + NOMBRE_CARPETA + "' and mimeType = 'application/vnd.google-apps.folder' and trashed = false";
        JsonNode lista = enviar(HttpRequest.newBuilder(URI.create(
                        "https://www.googleapis.com/drive/v3/files?fields=files(id)&q=" + url(q)))
                .header("Authorization", "Bearer " + token)
                .GET());
        if (lista.path("files").size() > 0) {
            carpetaId = lista.path("files").get(0).get("id").asString();
            return carpetaId;
        }
        JsonNode nueva = enviar(HttpRequest.newBuilder(URI.create("https://www.googleapis.com/drive/v3/files?fields=id"))
                .header("Authorization", "Bearer " + token)
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(
                        "{\"name\":\"" + NOMBRE_CARPETA + "\",\"mimeType\":\"application/vnd.google-apps.folder\"}")));
        carpetaId = nueva.get("id").asString();
        return carpetaId;
    }

    private JsonNode enviar(HttpRequest.Builder pedido) throws IOException, InterruptedException {
        HttpResponse<String> r = http.send(pedido.timeout(Duration.ofSeconds(60)).build(), HttpResponse.BodyHandlers.ofString());
        if (r.statusCode() / 100 != 2) {
            throw new IOException("Google respondió " + r.statusCode() + ": " + r.body());
        }
        return json.readTree(r.body());
    }

    private static String url(String v) {
        return URLEncoder.encode(v, StandardCharsets.UTF_8);
    }
}
