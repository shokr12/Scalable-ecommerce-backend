import express from "express";
import { User } from "./model.js";
import argon2 from "argon2"
import jwt from "jsonwebtoken"

const app = express.Router();


app.post("/register",async(req,res)=>{
    try {
        const {firstName,lastName,email,password,role,phoneNumber} = req.body
        let user = await User.findOne({email})
        if(user){
            return res.status(400).json({message:"User already exists"})
        }

        user=new User({
            firstName,
            lastName,
            email,
            password: await argon2.hash(password),
            role,
            phoneNumber
        })

        await user.save()

        const token = jwt.sign({id:user._id},process.env.JWT_SECRET,{expiresIn:"1h"})

        res.status(201).json({message:"User created successfully",user,token})
        
    } catch (error) {
        console.error(error)
        res.status(500).json({message:"Internal server error"})
    }
})

app.post("/login",async(req,res)=>{
    try {
        const {email,password} = req.body
        let user = await User.findOne({email})
        if(!user){
            return res.status(404).json({message:"User not found"})
        }

        const isPasswordValid = await argon2.verify(user.password,password)
        if(!isPasswordValid){
            return res.status(401).json({message:"Invalid password"})
        }

        const token = jwt.sign({id:user._id},process.env.JWT_SECRET,{expiresIn:"1h"})

        res.status(200).json({message:"User logged in successfully",user,token})
    } catch (error) {
        console.error(error)
        res.status(500).json({message:"Internal server error"})
    }
})








export default app