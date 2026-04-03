var express = require("express");
var router = express.Router();
let { checkLogin } = require('../utils/authHandler');
let messageController = require("../controllers/messages");
let messageModel = require('../schemas/messages');
let { uploadImage } = require('../utils/upload');

// GET / - Lấy tin nhắn cuối cùng của mỗi conversation
router.get("/", checkLogin, async function (req, res, next) {
    try {
        let userId = req.user._id;
        let result = await messageController.GetLastMessages(userId);
        res.send(result);
    } catch (error) {
        res.status(400).send({ message: error.message });
    }
});

// GET /:userID - Lấy tất cả tin nhắn giữa 2 user
router.get("/:userID", checkLogin, async function (req, res, next) {
    try {
        let currentUserId = req.user._id;
        let targetUserId = req.params.userID;

        let result = await messageController.GetConversation(currentUserId, targetUserId);
        
        if (result.length === 0) {
            return res.status(404).send({ message: "Không có tin nhắn nào", data: [] });
        }

        res.send(result);
    } catch (error) {
        res.status(400).send({ message: error.message });
    }
});

// POST / - Gửi tin nhắn (text hoặc file)
router.post("/", checkLogin, uploadImage.single('file'), async function (req, res, next) {
    try {
        let fromId = req.user._id;
        let toId = req.body.to;
        let type = 'text';
        let text = req.body.text;

        // Nếu có file upload
        if (req.file) {
            type = 'file';
            text = req.file.path; // Lưu đường dẫn file
        } else if (!req.body.text) {
            return res.status(400).send({ message: "Nội dung hoặc file không được để trống" });
        }

        // Kiểm tra toId hợp lệ
        if (!toId) {
            return res.status(400).send({ message: "userID nhận tin nhắn không được để trống" });
        }

        // Tạo tin nhắn mới
        let newMessage = messageController.CreateMessage(fromId, toId, type, text);
        await newMessage.save();

        // Populate to response
        let saved = await messageModel
            .findById(newMessage._id)
            .populate({
                path: 'from',
                select: 'username fullName avatarUrl'
            })
            .populate({
                path: 'to',
                select: 'username fullName avatarUrl'
            });

        res.status(201).send({
            message: "Gửi tin nhắn thành công",
            data: saved
        });
    } catch (error) {
        res.status(400).send({ message: error.message });
    }
});

module.exports = router;
