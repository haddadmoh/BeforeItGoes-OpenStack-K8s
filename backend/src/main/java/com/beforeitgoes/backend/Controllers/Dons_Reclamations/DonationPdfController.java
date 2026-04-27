package com.beforeitgoes.backend.Controllers.Dons_Reclamations;

import com.beforeitgoes.backend.Entities.Dons_Reclamations.Donation;
import com.beforeitgoes.backend.Repositories.Dons_Reclamations.DonationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.io.ByteArrayOutputStream;
import java.time.format.DateTimeFormatter;
import java.util.List;

@RestController
@RequestMapping("/api/donations")
@RequiredArgsConstructor
public class DonationPdfController {

    private final DonationRepository repo;

    @GetMapping("/vendor/{vendorId}/export-pdf")
    public ResponseEntity<byte[]> exportPdf(@PathVariable Long vendorId) {
        List<Donation> donations = repo.findByVendor_IdOrderByCreatedAtDesc(vendorId);

        byte[] pdf = generatePdf(donations);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_PDF);
        headers.setContentDispositionFormData("attachment", "donations.pdf");

        return ResponseEntity.ok().headers(headers).body(pdf);
    }

    private byte[] generatePdf(List<Donation> donations) {
        // HTML simple converti en PDF via CSS print
        StringBuilder html = new StringBuilder();
        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("dd/MM/yyyy");

        html.append("""
            <!DOCTYPE html>
            <html>
            <head>
            <meta charset="UTF-8"/>
            <style>
              body { font-family: Arial, sans-serif; margin: 40px; color: #163432; }
              h1 { color: #0b5d4b; border-bottom: 2px solid #0b5d4b; padding-bottom: 10px; }
              table { width: 100%; border-collapse: collapse; margin-top: 20px; }
              th { background: #0b5d4b; color: white; padding: 10px; text-align: left; }
              td { padding: 8px 10px; border-bottom: 1px solid #dbe8df; }
              tr:nth-child(even) { background: #f3faf6; }
              .badge { padding: 3px 8px; border-radius: 4px; font-size: 11px; font-weight: bold; }
              .EN_ATTENTE { background: #fff3cd; color: #856404; }
              .ACCEPTEE { background: #cce5ff; color: #004085; }
              .LIVREE { background: #d4edda; color: #155724; }
              .ANNULEE { background: #f8d7da; color: #721c24; }
              .footer { margin-top: 30px; font-size: 12px; color: #6b7f7c; text-align: center; }
            </style>
            </head>
            <body>
            <h1>🤝 My Donations Report</h1>
            <p>Generated on: """ + java.time.LocalDate.now().format(fmt) + """
            </p>
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Association</th>
                  <th>Offer</th>
                  <th>Quantity</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
            """);

        for (Donation d : donations) {
            html.append("<tr>")
                    .append("<td>#").append(d.getId()).append("</td>")
                    .append("<td>").append(d.getAssociation() != null ? d.getAssociation().getName() : "N/A").append("</td>")                    .append("<td>").append(d.getOffer() != null ? d.getOffer().getTitle() : "N/A").append("</td>")
                    .append("<td>").append(d.getQuantity()).append("</td>")
                    .append("<td><span class='badge ").append(d.getStatus()).append("'>").append(d.getStatus()).append("</span></td>")
                    .append("<td>").append(d.getCreatedAt() != null ? d.getCreatedAt().format(fmt) : "N/A").append("</td>")
                    .append("</tr>");
        }

        html.append("""
              </tbody>
            </table>
            <div class="footer">BeforeItGoes — Food Waste Reduction Platform</div>
            </body>
            </html>
            """);

        // Retourne HTML comme bytes — frontend le convertit en PDF via print
        return html.toString().getBytes(java.nio.charset.StandardCharsets.UTF_8);
    }
}