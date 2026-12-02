FROM oven/bun:1.4.4

WORKDIR /app
COPY --link . .

VOLUME ["onboarding:ro"]
CMD ["bun", "./script.ts"]
