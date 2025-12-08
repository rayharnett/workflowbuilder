# Reference Letter Automation Workflow

## Overview

This workflow automates the process of generating and sending reference letters in response to employee email requests. It integrates with email systems, Workday HCM, and uses LLM-powered document generation to create country-specific reference letters.

## Workflow Steps

### 1. Email Polling (`integration-email-poll`)
- **Purpose**: Monitor an HR email inbox for reference letter requests
- **LLM Instruction**: "Check if this email is from an employee requesting a reference letter. Look for keywords like 'reference letter', 'reference', 'recommendation letter', or 'employment verification'."
- **Configuration**:
  - Polls inbox every 5 minutes (300 seconds)
  - Marks processed emails as read
  - Filters emails using LLM to identify reference letter requests

### 2. Condition Check (`control-condition`)
- **Purpose**: Verify that a matching email was found
- **Logic**: Proceeds only if `selectedEmail` is not null

### 3. Extract Employee ID (`data-transform`)
- **Purpose**: Parse the email to extract employee identification
- **Logic**: 
  - Searches for employee ID pattern (e.g., EMP-12345)
  - Falls back to sender email address for lookup

### 4. Fetch Employee Data (`integration-workday-fetch`)
- **Purpose**: Retrieve employee information from Workday HCM
- **LLM Instruction**: "Extract only the data relevant for a reference letter: employee name, job title, department, employment dates, key skills, notable achievements, and education. Exclude sensitive information like salary, SSN, personal contact details, and performance review scores."
- **Data Fields Retrieved**:
  - Personal Information
  - Job Information
  - Skills & Competencies
  - Education
  - Certifications
  - Work History

### 5. Detect Country (`data-transform`)
- **Purpose**: Determine the employee's country for template selection
- **Logic**: Extracts country from work location or address data

### 6. Fill Document Template (`document-template-fill`)
- **Purpose**: Generate the reference letter content
- **LLM Instruction**: "Fill in the reference letter template with the provided employee data. Generate professional, accurate content for any placeholder fields. Ensure the tone is formal and appropriate for a reference letter. Adapt the language, format, and conventions to match the specified country's business culture."
- **Features**:
  - Country-specific templates (US, UK, CA, AU, DE, FR)
  - Markdown-based template with placeholders
  - LLM-assisted content generation
  - Cultural adaptation for different countries

### 7. Convert to PDF (`document-convert-pdf`)
- **Purpose**: Convert the filled template to a professional PDF document
- **Configuration**:
  - A4 page size, portrait orientation
  - Professional margins (25mm)
  - Footer with company name and page numbers
  - PDF metadata for document management

### 8. Generate Email Response (`llm-prompt`)
- **Purpose**: Create a professional email body to accompany the reference letter
- **LLM Instruction**: Generates a warm, professional response that:
  - Acknowledges the request
  - Confirms the attachment
  - Mentions country-specific preparation
  - Provides contact information
  - Wishes them well

### 9. Send Email (`integration-email-send`)
- **Purpose**: Reply to the original email with the reference letter attached
- **Features**:
  - Replies to original message thread
  - Attaches PDF reference letter
  - Uses professional HR department sender

### 10. Log to Database (`data-store`)
- **Purpose**: Record the transaction for audit and compliance
- **Data Stored**:
  - Employee information
  - Request timestamp
  - Generated letter details
  - Email delivery status

## Component Definitions Created

### Integration Components

#### 1. Email Poll (`integration/email-poll.json`)
- Polls email mailboxes (IMAP, Exchange, Gmail)
- LLM-powered email filtering
- Configurable poll intervals
- Mark as read functionality

#### 2. Workday Employee Data (`integration/workday-fetch.json`)
- Connects to Workday HCM API
- Retrieves employee data
- LLM-powered data filtering for privacy
- Configurable data fields

#### 3. Send Email (`integration/email-send.json`)
- SMTP email sending
- Attachment support
- Reply-to threading
- CC/BCC support

### Document Components

#### 4. Fill Document Template (`document/template-fill.json`)
- Multiple template sources (inline, file, URL)
- Country-specific template selection
- LLM-assisted content generation
- Multiple format support (Markdown, HTML, DOCX, Plain Text)

#### 5. Convert to PDF (`document/convert-to-pdf.json`)
- Multiple input formats
- Configurable page settings
- Header/footer templates
- PDF metadata
- File system or buffer output

## Environment Variables Required

```bash
# Email Configuration
EMAIL_PASSWORD=your_email_app_password

# Workday Configuration
WORKDAY_USERNAME=integration_user@company
WORKDAY_PASSWORD=workday_integration_password
```

## Country-Specific Templates

The workflow supports country-specific reference letter templates:

- **US**: More enthusiastic tone, emphasis on achievements
- **UK**: Reserved, formal tone, focus on competencies
- **CA**: Balanced approach, bilingual support
- **AU**: Direct, practical focus
- **DE**: Very formal, structured format
- **FR**: Formal with emphasis on qualifications

Templates should be placed in `/templates/` directory:
- `reference-letter-us.md`
- `reference-letter-uk.md`
- `reference-letter-ca.md`
- etc.

## Security Considerations

1. **Credential Management**: Use environment variables for sensitive credentials
2. **Data Privacy**: LLM filtering removes sensitive information (salary, SSN, etc.)
3. **Email Security**: Use app-specific passwords, not main account passwords
4. **Audit Trail**: All transactions logged to database
5. **Access Control**: Ensure Workday integration user has minimal required permissions

## Testing the Workflow

1. **Test Email**: Send a test email to the monitored inbox with text like:
   ```
   Hi HR,
   
   I would like to request a reference letter for my new job application.
   My employee ID is EMP-12345.
   
   Thank you!
   ```

2. **Monitor Logs**: Check workflow execution logs for each step

3. **Verify Output**: 
   - Check that PDF is generated correctly
   - Verify email is sent with attachment
   - Confirm database logging

## Customization Options

### Template Customization
- Edit `inlineTemplate` in node-6 properties
- Add custom country templates
- Modify LLM instructions for different tones

### Email Filtering
- Adjust `llmFilter` in node-1 to match different request types
- Add additional conditions in node-2

### Data Fields
- Modify `dataFields` in node-4 to retrieve different Workday data
- Adjust `llmFilterInstruction` for different privacy requirements

### PDF Styling
- Customize margins, page size, orientation in node-7
- Add custom headers/footers
- Modify PDF metadata

## Troubleshooting

### Email Not Detected
- Check LLM filter instruction
- Verify email credentials
- Confirm poll interval is appropriate

### Workday Connection Issues
- Verify API endpoint and credentials
- Check network connectivity
- Ensure integration user has proper permissions

### PDF Generation Fails
- Verify input format matches template type
- Check for template syntax errors
- Ensure output directory exists and is writable

### Email Not Sent
- Verify SMTP credentials
- Check firewall/network settings
- Confirm attachment size is within limits

## Future Enhancements

1. **Multi-language Support**: Add translation for non-English letters
2. **Digital Signatures**: Integrate e-signature capability
3. **Approval Workflow**: Add manager approval step before sending
4. **Template Library**: Build a library of templates for different purposes
5. **Analytics Dashboard**: Track reference letter requests and trends
6. **Batch Processing**: Handle multiple requests simultaneously
