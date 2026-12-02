import { test, expect } from "@playwright/test";


// Faz login no sistema
async function fazerLogin(page) {
    await page.goto("/login");

    await page.getByPlaceholder("Email").fill(process.env.E2E_EMAIL);
    await page.getByPlaceholder("Senha").fill(process.env.E2E_SENHA);
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page.getByRole("heading", { name: "A Fazer" })).toBeVisible();
}


// Localiza uma coluna do Kanban pelo título
function coluna(page, titulo) {
    return page.locator(".kanban-coluna").filter({
        has: page.getByRole("heading", { name: titulo }),
    });
}


test("Exercício 1 - CT-02: não permite salvar tarefa vazia", async ({ page, }) => {
    await fazerLogin(page);
    const colunaAFazer = coluna(page, "A Fazer");
    await colunaAFazer.locator(".kanban-btn-add").click();
    await expect(page.locator("#tarefa-texto")).toBeVisible();
    await page.getByRole("button", { name: "Salvar" }).click();


    // O modal continua aberto e o campo permanece vazio
    await expect(page.locator("#tarefa-texto")).toBeVisible();
    await expect(page.locator("#tarefa-texto")).toHaveValue("");

    // TODO: conferir a mensagem exata de erro devolvida pela API.
});


test("Exercício 2 - sair da conta e voltar para o login", async ({ page }) => {
    await fazerLogin(page);
    await page.getByRole("button", { name: "Sair" }).click();
    await expect(page).toHaveURL(/\/login$/);
});



test("Exercício 3 - criar, avançar, voltar e excluir tarefa", async ({ page }) => {
    await fazerLogin(page);

    const texto = `E2E ${Date.now()}`;

    // Localiza a coluna A Fazer
    const colunaAFazer = coluna(page, "A Fazer");

    // Abre o formulário
    await colunaAFazer.locator(".kanban-btn-add").click();

    // Preenche os campos
    await page.locator("#tarefa-texto").fill(texto);
    await page.locator("#tarefa-prioridade").selectOption({ index: 0 });
    await page.locator("#tarefa-projeto").selectOption({ index: 1 });
    await page.locator("#tarefa-responsavel").selectOption({ index: 0 });

    // Salva a tarefa
    await page.getByRole("button", { name: "Salvar" }).click();

    // Confirma que apareceu em A Fazer
    let tarefa = colunaAFazer.getByRole("listitem").filter({
        hasText: texto,
    });

    await expect(tarefa).toBeVisible();

    // Avança para Em Andamento
    await tarefa.getByRole("button", { name: "→" }).click();

    const colunaAndamento = coluna(page, "Em Andamento");

    tarefa = colunaAndamento.getByRole("listitem").filter({
        hasText: texto,
    });

    await expect(tarefa).toBeVisible();

    // Volta para A Fazer
    await tarefa.getByRole("button", { name: "←" }).click();

    tarefa = colunaAFazer.getByRole("listitem").filter({
        hasText: texto,
    });

    await expect(tarefa).toBeVisible();

    // Aceita a confirmação de exclusão

    // Aceita a confirmação de exclusão
    page.once("dialog", async dialog => {
        console.log("Confirmação:", dialog.message());
        await dialog.accept();
    });

    // Exclui pelo botão X
    await tarefa.getByRole("button", { name: "X" }).click();

    // Confere a exclusão
    await expect(tarefa).toHaveCount(0);

});
