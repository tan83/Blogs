ALTER TABLE "Interview"
ADD COLUMN "isDemo" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "isFeatured" BOOLEAN NOT NULL DEFAULT false;

INSERT INTO "Interview" (
    "id",
    "title",
    "summary",
    "coverImage",
    "guestName",
    "guestRole",
    "content",
    "status",
    "isDemo",
    "isFeatured",
    "order",
    "modalityKey",
    "createdAt",
    "updatedAt"
)
VALUES (
    'interview-demo-ai',
    'La inteligencia artificial y el futuro de las organizaciones',
    'Una conversación sobre oportunidades, adopción responsable y el papel de las personas en la transformación tecnológica.',
    '',
    'Invitada por confirmar',
    'Especialista en Inteligencia Artificial',
    'Una conversación sobre oportunidades, adopción responsable y el papel de las personas en la transformación tecnológica.' || E'\n\n' || 'Vista de demostración. La entrevista y las respuestas son ficticias.',
    'published',
    true,
    true,
    0,
    'innovation',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
);
