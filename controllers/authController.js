const User = require("../models/user.js");
const crypto = require("crypto");
const bcrypt = require("bcryptjs");

exports.register = async (request, reply) => {
  try {
    //validate body
    if (!request.body) {
      return;
    }
    const { name, email, password, country } = request.body;
    //validate fields
    const hashedPassword = await bcrypt.hash(password, 12);
    const user = new User({ name, email, password: hashedPassword, country });
    await user.save();
    reply.code(201).send({ message: "user registered successfully" });
  } catch (error) {
    reply.send(error);
  }
};

exports.login = async (request, reply) => {
  try {
    //validate body
    if (!request.body) {
      return;
    }
    const { email, password } = request.body;
    const user = User.findOne({ email });
    if (!user) {
      return reply.code(400).send("InvalidEmail or Password");
    }
    //validate the password
    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      return reply.code(400).send({ message: "Invalid email or password" });
    }

    const token = request.server.jwt.sign({ id: user._id });
    reply.send({ token });
  } catch (error) {
    reply.send(error);
  }
};

exports.forgotPassword = async (request,reply)=>{
    try {
        const {email}=request.body
        const user=await User.findOne({email})
        if(!user){
            return reply.notFound("User not found")
        }

        const resetToken=crypto.randomBytes(32).toString("hex")
        const resetPasswordExpire= Date.now()+10*60*1000;

        user.resetPasswordToken = resetToken
        user.resetPasswordExpiry=resetPasswordExpire

        await user.save({validateBeforeSave:false})

        const resetUrl = `http://localhost:${process.env.PORT}/api/auth/reset-password/${resetToken}`

        reply.send({resetUrl})

    } catch (error) {
        reply.send(error)
    }
}

exports.resetPassword = async (request,reply)=>{
    const resetToken=request.params.token
    const {newPassword} = request.body
    const user=await User.findOne({
        resetPasswordToken:resetToken,
        resetPasswordExpiry:{$gt:Date.now()},
    })
    if(!user){
        return reply.badRequest("Invalid or expired password reset token")
    }

    //hash the password
    const hasedPassword=await bcrypt.hash(newPassword,12)
    user.password=hasedPassword
    user.resetPasswordToken=undefined
    user.resetPasswordExpiry=undefined

    await user.save()

    reply.send({message:"password reset successful"})
}

exports.logout=async (request,reply)=>{
    //JWT are stateless , use refresh token or blacklist token
    reply.send({message:"User logged out"})
}