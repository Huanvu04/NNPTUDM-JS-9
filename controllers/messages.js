let messageModel = require('../schemas/messages');
const mongoose = require('mongoose');

module.exports = {
    CreateMessage: function (from, to, type, text) {
        return new messageModel({
            from: from,
            to: to,
            type: type,
            text: text
        });
    },
    GetConversation: async function (userId, targetUserId) {
        try {
            return await messageModel.find({
                isDeleted: false,
                $or: [
                    { from: userId, to: targetUserId },
                    { from: targetUserId, to: userId }
                ]
            })
            .populate({
                path: 'from',
                select: 'username fullName avatarUrl'
            })
            .populate({
                path: 'to',
                select: 'username fullName avatarUrl'
            })
            .sort({ createdAt: 1 });
        } catch (error) {
            return [];
        }
    },
    GetLastMessages: async function (userId) {
        try {
            // Lấy danh sách unique users (người nhắn hoặc được nhắn)
            const messages = await messageModel.aggregate([
                {
                    $match: {
                        isDeleted: false,
                        $or: [
                            { from: mongoose.Types.ObjectId(userId) },
                            { to: mongoose.Types.ObjectId(userId) }
                        ]
                    }
                },
                {
                    $sort: { createdAt: -1 }
                },
                {
                    $group: {
                        _id: {
                            $cond: [
                                { $eq: ['$from', mongoose.Types.ObjectId(userId)] },
                                '$to',
                                '$from'
                            ]
                        },
                        lastMessage: { $first: '$$ROOT' }
                    }
                }
            ]);

            // Populate user info
            const result = await messageModel.populate(messages, {
                path: 'lastMessage.from',
                select: 'username fullName avatarUrl'
            });
            
            return await messageModel.populate(result, {
                path: 'lastMessage.to',
                select: 'username fullName avatarUrl'
            });
        } catch (error) {
            console.log(error);
            return [];
        }
    }
};
