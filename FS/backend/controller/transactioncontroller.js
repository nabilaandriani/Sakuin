
const pool = require("../config/db");

const applyToDream = async (client, tx, sign) => {
  if (tx.type !== "expense" || !tx.saving_id) return;

  const result = await client.query(
    `
    UPDATE dream_goals
    SET terkumpul = GREATEST(
      COALESCE(terkumpul, 0) + $1::numeric,
      0
    )
    WHERE id = $2 AND user_id = $3
    `,
    [sign * Number(tx.amount), tx.saving_id, tx.user_id]
  );

  if (sign > 0 && result.rowCount === 0) {
    const error = new Error("Tujuan impian tidak ditemukan");
    error.status = 404;
    throw error;
  }
};

const sendError = (res, error, fallbackMessage) => {
  console.error("Transaction error:", error.message);

  return res.status(error.status || 500).json({
    success: false,
    message: error.status ? error.message : fallbackMessage,
  });
};

const validateTransaction = ({ title, category, amount, type, date }) => {
  if (
    typeof title !== "string" ||
    !title.trim() ||
    typeof category !== "string" ||
    !category.trim() ||
    amount === undefined ||
    amount === null ||
    !Number.isFinite(Number(amount)) ||
    Number(amount) <= 0 ||
    !["income", "expense"].includes(type) ||
    !date ||
    Number.isNaN(new Date(date).getTime())
  ) {
    const error = new Error("Data transaksi tidak valid");
    error.status = 400;
    throw error;
  }
};

const resolveSavingId = (type, savingId) => {
  if (type !== "expense" || !savingId) return null;
  return savingId;
};

// GET ALL TRANSACTIONS
const getTransactions = async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await pool.query(
      `
      SELECT *
      FROM transactions
      WHERE user_id = $1
      ORDER BY date DESC, id DESC
      `,
      [userId]
    );

    return res.status(200).json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    return sendError(res, error, "Gagal mengambil data transaksi");
  }
};

// GET SUMMARY
const getSummary = async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await pool.query(
      `
      SELECT
        COALESCE(
          SUM(amount) FILTER (WHERE type = 'income'), 0
        ) AS income,
        COALESCE(
          SUM(amount) FILTER (WHERE type = 'expense'), 0
        ) AS expense
      FROM transactions
      WHERE user_id = $1
      `,
      [userId]
    );

    const income = Number(result.rows[0].income);
    const expense = Number(result.rows[0].expense);

    return res.status(200).json({
      success: true,
      data: {
        totalIncome: income,
        totalExpense: expense,
        netSurplus: income - expense,
      },
    });
  } catch (error) {
    return sendError(res, error, "Gagal mengambil ringkasan transaksi");
  }
};

// CREATE TRANSACTION
const createTransaction = async (req, res) => {
  const client = await pool.connect();

  try {
    const userId = req.user.id;
    const { title, category, amount, type, date } = req.body;
    const savingId = resolveSavingId(type, req.body.saving_id);

    validateTransaction({ title, category, amount, type, date });

    await client.query("BEGIN");

    const newTx = await client.query(
      `
      INSERT INTO transactions
        (title, category, amount, type, date, user_id, saving_id)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
      `,
      [
        title.trim(),
        category.trim(),
        Number(amount),
        type,
        date,
        userId,
        savingId,
      ]
    );

    await applyToDream(client, newTx.rows[0], 1);

    await client.query("COMMIT");

    return res.status(201).json({
      success: true,
      message: "Transaksi berhasil disimpan",
      data: newTx.rows[0],
    });
  } catch (error) {
    await client.query("ROLLBACK");
    return sendError(res, error, "Gagal menyimpan transaksi");
  } finally {
    client.release();
  }
};

// UPDATE TRANSACTION
const updateTransaction = async (req, res) => {
  const client = await pool.connect();

  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { title, category, amount, type, date } = req.body;
    const savingId = resolveSavingId(type, req.body.saving_id);

    if (!/^\d+$/.test(String(id))) {
      return res.status(400).json({
        success: false,
        message: "ID transaksi tidak valid",
      });
    }

    validateTransaction({ title, category, amount, type, date });

    await client.query("BEGIN");

    const oldResult = await client.query(
      `
      SELECT *
      FROM transactions
      WHERE id = $1 AND user_id = $2
      FOR UPDATE
      `,
      [id, userId]
    );

    const oldTx = oldResult.rows[0];

    if (!oldTx) {
      const error = new Error("Transaksi tidak ditemukan");
      error.status = 404;
      throw error;
    }

    await applyToDream(client, oldTx, -1);

    const updated = await client.query(
      `
      UPDATE transactions
      SET
        title = $1,
        category = $2,
        amount = $3,
        type = $4,
        date = $5,
        saving_id = $6
      WHERE id = $7 AND user_id = $8
      RETURNING *
      `,
      [
        title.trim(),
        category.trim(),
        Number(amount),
        type,
        date,
        savingId,
        id,
        userId,
      ]
    );

    await applyToDream(client, updated.rows[0], 1);

    await client.query("COMMIT");

    return res.status(200).json({
      success: true,
      message: "Transaksi berhasil diperbarui",
      data: updated.rows[0],
    });
  } catch (error) {
    await client.query("ROLLBACK");
    return sendError(res, error, "Gagal memperbarui transaksi");
  } finally {
    client.release();
  }
};

// DELETE TRANSACTION
const deleteTransaction = async (req, res) => {
  const client = await pool.connect();

  try {
    const userId = req.user.id;
    const { id } = req.params;

    if (!/^\d+$/.test(String(id))) {
      return res.status(400).json({
        success: false,
        message: "ID transaksi tidak valid",
      });
    }

    await client.query("BEGIN");

    const oldResult = await client.query(
      `
      SELECT *
      FROM transactions
      WHERE id = $1 AND user_id = $2
      FOR UPDATE
      `,
      [id, userId]
    );

    const oldTx = oldResult.rows[0];

    if (!oldTx) {
      const error = new Error("Transaksi tidak ditemukan");
      error.status = 404;
      throw error;
    }

    await applyToDream(client, oldTx, -1);

    await client.query(
      `
      DELETE FROM transactions
      WHERE id = $1 AND user_id = $2
      `,
      [id, userId]
    );

    await client.query("COMMIT");

    return res.status(200).json({
      success: true,
      message: "Transaksi berhasil dihapus",
    });
  } catch (error) {
    await client.query("ROLLBACK");
    return sendError(res, error, "Gagal menghapus transaksi");
  } finally {
    client.release();
  }
};

module.exports = {
  getTransactions,
  getSummary,
  createTransaction,
  updateTransaction,
  deleteTransaction,
};
