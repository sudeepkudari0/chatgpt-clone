# Chat-Gpt Clone

A full-featured ChatGPT clone built with Next.js 15, powered by Google Gemini AI using the official Google Generative AI SDK.

## ✨ Features

- **🤖 Google Gemini AI Integration**: Powered by the latest Google Gemini models (2.0/2.5 series)
- **💬 Real-time Streaming**: Smooth streaming responses for a natural chat experience
- **🔍 Google Search Grounding**: Enable web search for real-time information
- **📁 Multi-format File Support**: 
  - Images (JPG, PNG, GIF, WebP)
  - Documents (PDF, DOC, DOCX, TXT, CSV)
  - YouTube URLs (direct video analysis)
- **🎨 Modern UI**: Beautiful, responsive interface with dark/light mode
- **👤 User Authentication**: Secure authentication with NextAuth
- **💾 Chat History**: Persistent chat history with PostgreSQL
- **🚀 Rate Limiting**: Built-in rate limiting for anonymous users
- **📱 PWA Support**: Installable as a Progressive Web App
- **🌐 Share Conversations**: Share chat conversations via public links

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ or Bun
- PostgreSQL database
- Google Generative AI API key

### Installation

1. Clone the repository:
```bash
git clone <your-repo-url>
cd chatgpt-clone
```

2. Install dependencies:
```bash
npm install
# or
bun install
```

3. Set up environment variables:

Copy `.env.example` to `.env` and fill in your credentials:

```bash
cp .env.example .env
```

**Required Environment Variables:**

- `DATABASE_URL`: PostgreSQL connection string
- `GOOGLE_GENERATIVE_AI_API_KEY`: Get from [Google AI Studio](https://makersuite.google.com/app/apikey)
- `NEXTAUTH_URL`: Your application URL (e.g., `http://localhost:3000`)
- `NEXTAUTH_SECRET`: Generate with `openssl rand -base64 32`

**Optional Environment Variables:**

- `GOOGLE_MODEL_NAME`: Default model (default: `gemini-2.0-flash-exp`)
- `GOOGLE_PLACES_API_KEY`: For explore/places feature
- `R2_*`: Cloudflare R2 configuration for file uploads

4. Set up the database:
```bash
npx prisma generate
npx prisma db push
```

5. Run the development server:
```bash
npm run dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) to start chatting!

## 🔑 Getting Your Google API Key

1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Sign in with your Google account
3. Click "Create API Key"
4. Copy the API key and add it to your `.env` file as `GOOGLE_GENERATIVE_AI_API_KEY`

**Note**: Google Gemini API offers a generous free tier with high rate limits.

## 🎯 Available Gemini Models

Configure the model using the `GOOGLE_MODEL_NAME` environment variable:

- `gemini-2.0-flash-exp` (default) - Latest experimental flash model
- `gemini-2.5-flash` - Fast, efficient model
- `gemini-2.5-pro` - Most capable model
- `gemini-1.5-flash` - Previous generation, reliable
- `gemini-1.5-pro` - Previous generation, high capability

## 📁 File Input Support

The application supports multiple file types:

### Images
- Formats: JPG, JPEG, PNG, GIF, WebP
- Max size: 5MB
- Click the image icon in the chat input to upload

### Documents
- Formats: PDF, DOC, DOCX, TXT, CSV
- Gemini can read and analyze document content
- Upload via the file picker

### YouTube Videos
- Paste YouTube URLs directly in messages
- Gemini can analyze video content and answer questions about it
- Supported formats: `youtube.com/watch?v=...` or `youtu.be/...`

## 🔍 Google Search Grounding

Enable web search to get real-time information:

1. Click the search icon (🔍) in the chat input
2. Ask questions that require current information
3. Gemini will search the web and provide up-to-date answers

**Example queries:**
- "What's the current weather in New York?"
- "Latest news about AI developments"
- "Current stock price of Tesla"

## 🏗️ Tech Stack

- **Framework**: Next.js 15 (App Router)
- **AI SDK**: Vercel AI SDK with Google provider
- **AI Model**: Google Gemini 2.0/2.5
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: NextAuth v5
- **Styling**: Tailwind CSS
- **UI Components**: Radix UI
- **File Storage**: Cloudflare R2 (optional)
- **PWA**: next-pwa

## 📦 Project Structure

```
/src
  /app
    /api
      /chat          # Main chat API endpoint
      /auth          # Authentication endpoints
      /admin         # Admin panel endpoints
    /chat/[chatId]   # Chat page
    /login           # Login page
    /signup          # Signup page
  /components
    /chat            # Chat UI components
    /ui              # Reusable UI components
  /lib
    db.ts           # Database client
    utils.ts        # Utility functions
  /constants
    system-prompts.ts # AI system prompts
/prisma
  schema.prisma     # Database schema
```

## 🔧 Configuration

### Safety Settings

The application uses permissive safety settings by default. You can adjust them in `/src/app/api/chat/route.ts`:

```typescript
safetySettings: [
  {
    category: "HARM_CATEGORY_HATE_SPEECH",
    threshold: "BLOCK_NONE", // Change to BLOCK_LOW_AND_ABOVE, etc.
  },
  // ... other categories
]
```

### Rate Limiting

Anonymous users are limited to 5 messages per 24 hours. Adjust in `/src/app/api/chat/route.ts`:

```typescript
const RATE_LIMIT_CONFIG = {
  maxRequests: 5,
  windowMs: 24 * 60 * 60 * 1000,
};
```

### Model Parameters

Customize model behavior in the `streamText` call:

```typescript
{
  maxTokens: 8192,      // Maximum response length
  temperature: 0.7,     // Creativity (0.0 - 2.0)
}
```

## 🚀 Deployment

### Vercel (Recommended)

1. Push your code to GitHub
2. Import project in [Vercel](https://vercel.com)
3. Add environment variables
4. Deploy!

### Other Platforms

The app can be deployed to any platform supporting Next.js 15:
- Railway
- Render
- AWS
- Google Cloud
- Self-hosted

## 📝 Key API Routes

- `POST /api/chat` - Main chat endpoint with streaming
- `POST /api/auth/signup` - User registration
- `POST /api/chat/share` - Share conversations
- `GET /api/admin/users` - User management (admin only)

## 🎨 Customization

### System Prompt

Edit the AI behavior in `/src/constants/system-prompts.ts`:

```typescript
export const SYSTEM_PROMPTS = {
  DEFAULT: `Your custom system prompt here...`,
};
```

### Branding

Update logos in `/public/`:
- `logo.png` - Main logo
- `logo-dark.png` - Dark mode logo
- `logo-light.png` - Light mode logo

## 🐛 Troubleshooting

### "API key not configured" error
- Ensure `GOOGLE_GENERATIVE_AI_API_KEY` is set in `.env`
- Restart the development server after adding environment variables

### Database connection errors
- Check your `DATABASE_URL` format
- Run `npx prisma generate && npx prisma db push`

### File upload not working
- Configure Cloudflare R2 environment variables
- Or disable file upload feature

### Google Search not working
- Google Search grounding is built into the Gemini API
- Ensure you're using a compatible model (2.0/2.5 series)
- Click the search icon to enable it for each query

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

This project is open source and available under the MIT License.

## 🙏 Acknowledgments

- [Vercel AI SDK](https://sdk.vercel.ai) for the excellent AI integration tools
- [Google Gemini](https://deepmind.google/technologies/gemini/) for the powerful AI models
- [Next.js](https://nextjs.org) for the amazing framework
- [Radix UI](https://www.radix-ui.com/) for accessible UI components

## 📞 Support

For issues and questions:
- Open an issue on GitHub
- Check existing issues for solutions
- Review the [Vercel AI SDK docs](https://sdk.vercel.ai)
- Review the [Google Gemini docs](https://ai.google.dev)

---

Built with ❤️ using Next.js and Google Gemini AI
