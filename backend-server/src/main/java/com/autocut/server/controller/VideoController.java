package com.autocut.server.controller;

import org.springframework.web.bind.annotation.CrossOrigin;

import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.client.RestTemplate; // Naya import
import org.springframework.http.HttpEntity; // Naya import
import org.springframework.http.HttpHeaders; // Naya import
import org.springframework.http.MediaType; // Naya import

import java.io.File;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.HashMap;
import java.util.Map;

@RestController
@CrossOrigin(origins = "*")
@RequestMapping("/api/videos")
public class VideoController {

    private final String UPLOAD_DIR = "uploads/";

    // Naya RestTemplate object jo Python ko call karega
    private final RestTemplate restTemplate = new RestTemplate();

    @PostMapping("/upload")
    public ResponseEntity<Map<String, Object>> uploadVideo(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "cutSilences", defaultValue = "true") boolean cutSilences,
            @RequestParam(value = "subtitles", defaultValue = "false") boolean subtitles,
            @RequestParam(value = "highlights", defaultValue = "false") boolean highlights) {

        Map<String, Object> response = new HashMap<>();

        try {
            File uploadDir = new File(UPLOAD_DIR);
            if (!uploadDir.exists()) {
                uploadDir.mkdirs();
            }

            String fileName = file.getOriginalFilename();
            Path filePath = Paths.get(UPLOAD_DIR + fileName);
            Files.copy(file.getInputStream(), filePath, StandardCopyOption.REPLACE_EXISTING);

            System.out.println("✅ File saved in Spring Boot: " + fileName);

            // ==========================================
            // 🔥 NAYA CODE: Python (FastAPI) ko call lagana 🔥
            // ==========================================
            String pythonApiUrl = "http://localhost:8000/process-video";

            // Python ko bhejne ke liye JSON data prepare kiya
            Map<String, Object> pythonRequest = new HashMap<>();
            pythonRequest.put("file_path", filePath.toAbsolutePath().toString());
            pythonRequest.put("cut_silences", cutSilences);
            pythonRequest.put("generate_subtitles", subtitles);
            pythonRequest.put("extract_highlights", highlights);

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<Map<String, Object>> requestEntity = new HttpEntity<>(pythonRequest, headers);

            System.out.println("🚀 Sending request to Python AI Engine...");

            // Yahan Spring Boot actually Python API ko hit kar raha hai!
            Map<String, Object> pythonResponse = restTemplate.postForObject(pythonApiUrl, requestEntity, Map.class);

            System.out.println("🤖 Python replied: " + pythonResponse);
            // ==========================================

            response.put("message", "File uploaded and sent to AI successfully!");
            response.put("ai_status", pythonResponse);

            return ResponseEntity.ok(response);

        } catch (Exception e) {
            System.out.println("❌ Error: " + e.getMessage());
            response.put("error", "Failed to process video");
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    @GetMapping("/download")
    public ResponseEntity<Resource> downloadFile(@RequestParam("filePath") String filePath) {
        try {
            Path path = Paths.get(filePath);
            Resource resource = new UrlResource(path.toUri());

            if (resource.exists() || resource.isReadable()) {
                return ResponseEntity.ok()
                        .header(HttpHeaders.CONTENT_DISPOSITION,
                                "attachment; filename=\"" + resource.getFilename() + "\"")
                        .body(resource);
            } else {
                throw new RuntimeException("File nahi mili ya read nahi ho pa rahi!");
            }
        } catch (Exception e) {
            System.out.println("❌ Download Error: " + e.getMessage());
            return ResponseEntity.internalServerError().build();
        }
    }
}